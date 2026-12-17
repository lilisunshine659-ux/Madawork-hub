import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { isFuture } from "./format";

export const SESSION_COOKIE = "vaa_session";
const SESSION_DAYS = 30;

/* ---------- Passwords (scrypt, per-user salt) ---------- */

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, (err, key) => (err ? reject(err) : resolve(key)));
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `s1$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [version, saltHex, keyHex] = stored.split("$");
  if (version !== "s1" || !saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const key = await derive(password, Buffer.from(saltHex, "hex"));
  return key.length === expected.length && timingSafeEqual(key, expected);
}

/* ---------- Cookies ---------- */

export type SessionCookieOptions = {
  httpOnly: true;
  path: "/";
  secure: boolean;
  sameSite: "none" | "lax";
  partitioned?: true;
};

/**
 * The public app is always served behind the platform's HTTPS gateway, often
 * inside a cross-site preview frame that blocks plain cookies. In production
 * we emit the CHIPS-compatible cookie. Set APP_COOKIE_MODE=lax for a classic
 * same-site self-host over plain HTTP, or APP_COOKIE_MODE=embedded to force
 * the embedded behaviour in development.
 */
export async function cookieOptions(): Promise<SessionCookieOptions> {
  const mode = process.env.APP_COOKIE_MODE;
  const embedded = mode ? mode === "embedded" : process.env.NODE_ENV === "production";
  return embedded
    ? { httpOnly: true, path: "/", secure: true, sameSite: "none", partitioned: true }
    : { httpOnly: true, path: "/", secure: false, sameSite: "lax" };
}

export function serializeCookie(
  name: string,
  value: string,
  opts: SessionCookieOptions,
  attrs: { maxAge?: number; expires?: Date } = {},
): string {
  const parts = [`${name}=${value}`, `Path=${opts.path}`];
  if (attrs.maxAge !== undefined) parts.push(`Max-Age=${attrs.maxAge}`);
  if (attrs.expires) parts.push(`Expires=${attrs.expires.toUTCString()}`);
  if (opts.httpOnly) parts.push("HttpOnly");
  if (opts.secure) parts.push("Secure");
  parts.push(`SameSite=${opts.sameSite}`);
  if (opts.partitioned) parts.push("Partitioned");
  return parts.join("; ");
}

export function readRequestCookie(req: Request, name: string): string | null {
  const header = req.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) {
      try {
        return decodeURIComponent(part.slice(i + 1).trim());
      } catch {
        return part.slice(i + 1).trim();
      }
    }
  }
  return null;
}

/* ---------- Sessions + device tracking ---------- */

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export type SessionMeta = { userAgent?: string | null; ip?: string | null };

export function metaFromHeaders(h: Headers): SessionMeta {
  const xff = h.get("x-forwarded-for");
  const ip = (xff ? xff.split(",")[0]?.trim() : null) || h.get("x-real-ip") || null;
  const ua = h.get("user-agent");
  return { ip, userAgent: ua ? ua.slice(0, 500) : null };
}

export async function createSessionRecord(userId: number, meta: SessionMeta = {}) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.insert(sessions).values({
    id: hashToken(token),
    userId,
    expiresAt,
    userAgent: meta.userAgent ?? null,
    ip: meta.ip ?? null,
    lastSeenAt: new Date(),
  });
  return { token, expiresAt };
}

export async function createSession(userId: number) {
  const meta = metaFromHeaders(await headers());
  const { token, expiresAt } = await createSessionRecord(userId, meta);
  (await cookies()).set(SESSION_COOKIE, token, { ...(await cookieOptions()), expires: expiresAt });
}

export async function deleteSessionByToken(token: string) {
  await db.delete(sessions).where(eq(sessions.id, hashToken(token)));
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await deleteSessionByToken(token);
  jar.set(SESSION_COOKIE, "", { ...(await cookieOptions()), maxAge: 0 });
}

// Throttled "last seen" updates so device monitoring stays fresh without a
// write on every single request.
const lastTouch = new Map<string, number>();
function touchSessionThrottled(rawToken: string) {
  const now = Date.now();
  const last = lastTouch.get(rawToken) ?? 0;
  if (now - last < 5 * 60_000) return;
  if (lastTouch.size > 5000) lastTouch.clear();
  lastTouch.set(rawToken, now);
  const id = hashToken(rawToken);
  db.update(sessions).set({ lastSeenAt: new Date() }).where(eq(sessions.id, id)).catch(() => {});
}

export const getUser = cache(async () => {
  const h = await headers();
  // x-vaa-token comes from the middleware cookie-free fallback (?vaa=) used
  // inside embedded previews that block cookies.
  const token = (await cookies()).get(SESSION_COOKIE)?.value ?? h.get("x-vaa-token");
  if (!token) return null;
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      premiumUntil: users.premiumUntil,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  const user = rows[0] ?? null;
  if (user) touchSessionThrottled(token);
  return user;
});

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getUser>>>;

/** Hashed id of the session making the current request (to flag "this device"). */
export async function currentSessionRowId(): Promise<string | null> {
  const h = await headers();
  const token = (await cookies()).get(SESSION_COOKIE)?.value ?? h.get("x-vaa-token");
  return token ? hashToken(token) : null;
}

export function hasAccess(user: SessionUser): boolean {
  return user.role === "admin" || isFuture(user.premiumUntil);
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect("/connexion");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/offres");
  return user;
}

/* ---------- Basic in-memory rate limiting ---------- */

const hits = new Map<string, { n: number; reset: number }>();

export function limited(key: string, max: number): boolean {
  const h = hits.get(key);
  return !!h && h.reset > Date.now() && h.n >= max;
}

export function hit(key: string, windowMs = 15 * 60_000) {
  const now = Date.now();
  if (hits.size > 10_000) {
    for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  }
  const h = hits.get(key);
  if (!h || h.reset < now) hits.set(key, { n: 1, reset: now + windowMs });
  else h.n += 1;
}

export function clearHits(key: string) {
  hits.delete(key);
}
