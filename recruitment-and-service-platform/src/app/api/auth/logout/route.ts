import {
  SESSION_COOKIE,
  cookieOptions,
  deleteSessionByToken,
  readRequestCookie,
  serializeCookie,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const url = new URL(req.url);
  const token = readRequestCookie(req, SESSION_COOKIE) ?? url.searchParams.get("vaa");
  if (token) await deleteSessionByToken(token);

  const expired = serializeCookie(SESSION_COOKIE, "", await cookieOptions(), { maxAge: 0 });
  return new Response(null, {
    status: 303,
    headers: { location: "/", "set-cookie": expired },
  });
}
