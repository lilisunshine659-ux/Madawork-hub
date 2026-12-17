import {
  SESSION_COOKIE,
  cookieOptions,
  createSessionRecord,
  metaFromHeaders,
  serializeCookie,
} from "@/lib/auth";
import { clientIp, loginUser } from "@/lib/auth-core";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const fd = await req.formData().catch(() => null);
  const get = (name: string) => {
    const v = fd?.get(name);
    return typeof v === "string" ? v : "";
  };

  const result = await loginUser(get("email"), get("password"), await clientIp(req));
  if (!result.ok) {
    return new Response(null, {
      status: 303,
      headers: { location: `/connexion?e=${result.code}` },
    });
  }

  const { token, expiresAt } = await createSessionRecord(
    result.id,
    metaFromHeaders(req.headers),
  );
  const cookie = serializeCookie(SESSION_COOKIE, token, await cookieOptions(), {
    expires: expiresAt,
  });

  const destination = result.role === "admin" ? "/admin" : "/offres";
  // `vaa` keeps the session inside embedded preview webviews that block
  // third-party cookies; ordinary browsers also receive the HttpOnly cookie.
  const location = `${destination}?vaa=${encodeURIComponent(token)}`;

  return new Response(null, {
    status: 303,
    headers: { location, "set-cookie": cookie },
  });
}
