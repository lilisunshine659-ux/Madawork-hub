import {
  cookieOptions,
  createSessionRecord,
  metaFromHeaders,
  serializeCookie,
} from "@/lib/auth";
import { clientIp, registerUser } from "@/lib/auth-core";

export const dynamic = "force-dynamic";

/**
 * Classic HTML form endpoint (progressive enhancement): the registration
 * page posts here without any JavaScript / Server Action dependency.
 * Errors come back as ?e=<code> for the page to translate.
 */
export async function POST(req: Request) {
  const fd = await req.formData().catch(() => null);
  const get = (name: string) => {
    const v = fd?.get(name);
    return typeof v === "string" ? v : "";
  };

  const result = await registerUser(get("name"), get("email"), get("password"), await clientIp(req));

  if (!result.ok) {
    return new Response(null, {
      status: 303,
      headers: { location: `/inscription?e=${result.code}` },
    });
  }

  const { token, expiresAt } = await createSessionRecord(result.id, metaFromHeaders(req.headers));
  const cookie = serializeCookie(
    "vaa_session",
    token,
    await cookieOptions(),
    { expires: expiresAt },
  );

  const destination = result.role === "admin" ? "/admin" : "/offres";
  return new Response(null, {
    status: 303,
    headers: {
      location: `${destination}?vaa=${encodeURIComponent(token)}`,
      "set-cookie": cookie,
    },
  });
}
