import { LANG_COOKIE } from "@/lib/i18n";
import { cookieOptions, serializeCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Classic form endpoint for the FR / MG switch in the header. */
export async function POST(req: Request) {
  const fd = await req.formData().catch(() => null);
  const lang = fd?.get("lang") === "mg" ? "mg" : "fr";
  const cookie = serializeCookie(LANG_COOKIE, lang, await cookieOptions(), {
    maxAge: 31_536_000,
  });

  // Come back to the page the user was on (same site path only).
  let location = "/";
  const referer = req.headers.get("referer");
  if (referer) {
    try {
      const u = new URL(referer);
      if (u.pathname.startsWith("/") && !u.pathname.startsWith("/api/")) {
        location = u.pathname + u.search;
      }
    } catch {
      // keep "/"
    }
  }

  return new Response(null, {
    status: 303,
    headers: { location, "set-cookie": cookie },
  });
}
