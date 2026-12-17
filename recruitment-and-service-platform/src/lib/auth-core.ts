import { count, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { clearHits, hashPassword, hit, limited, verifyPassword } from "./auth";

export type AuthErrorCode =
  | "required"
  | "email"
  | "password"
  | "email_used"
  | "login"
  | "too_many";

export type AuthResult =
  | { ok: true; id: number; role: "admin" | "member" }
  | { ok: false; code: AuthErrorCode };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Verified against when the e-mail is unknown, so both paths take the same time.
let dummyHash: Promise<string> | undefined;

export async function clientIp(req: Request): Promise<string> {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

export async function registerUser(
  rawName: string,
  rawEmail: string,
  password: string,
  ip: string,
): Promise<AuthResult> {
  const name = rawName.trim().slice(0, 80);
  const email = rawEmail.trim().slice(0, 200).toLowerCase();

  if (name.length < 2) return { ok: false, code: "required" };
  if (!EMAIL_RE.test(email)) return { ok: false, code: "email" };
  if (password.length < 8 || password.length > 200) return { ok: false, code: "password" };

  const ipKey = `register|${ip}`;
  if (limited(ipKey, 10)) return { ok: false, code: "too_many" };
  hit(ipKey, 60 * 60_000);

  const passwordHash = await hashPassword(password);
  const created = await db.transaction(async (tx) => {
    // Serialise registrations so exactly one account can ever be "the first".
    await tx.execute(sql`select pg_advisory_xact_lock(727001)`);
    const [{ total }] = await tx.select({ total: count() }).from(users);
    const role = total === 0 ? "admin" : "member";
    const [row] = await tx
      .insert(users)
      .values({ name, email, passwordHash, role })
      .onConflictDoNothing({ target: users.email })
      .returning({ id: users.id });
    return row ? { id: row.id, role } : null;
  });

  if (!created) return { ok: false, code: "email_used" };
  return { ok: true, id: created.id, role: created.role as "admin" | "member" };
}

export async function loginUser(
  rawEmail: string,
  password: string,
  ip: string,
): Promise<AuthResult> {
  const email = rawEmail.trim().slice(0, 200).toLowerCase();
  if (!email || !password) return { ok: false, code: "required" };

  const ipKey = `login|${ip}|${email}`;
  const emailKey = `login|${email}`;
  if (limited(ipKey, 8) || limited(emailKey, 30)) return { ok: false, code: "too_many" };

  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  dummyHash ??= hashPassword("not-a-real-password");
  const valid = await verifyPassword(
    password.slice(0, 200),
    user?.passwordHash ?? (await dummyHash),
  );
  if (!user || !valid) {
    hit(ipKey);
    hit(emailKey);
    return { ok: false, code: "login" };
  }

  clearHits(ipKey);
  return { ok: true, id: user.id, role: user.role as "admin" | "member" };
}
