import { NextResponse, type NextRequest } from "next/server";

const TOKEN_RE = /^[A-Za-z0-9_-]{20,200}$/;

/**
 * Cookie-free session fallback for embedded preview webviews that block
 * third-party cookies (measured in the Arena preview pane on Firefox ETP:
 * document.cookie round-trip fails and a successful login bounces back to
 * /connexion).
 *
 * The one-tap demo route issues a session token and lands on
 * `/...?vaa=<token>`. This middleware turns that token into the session for
 * the downstream app through a request header (read by getUser) and an
 * injected Cookie header. Normal visitors keep using the HttpOnly cookie;
 * this path only activates with an explicit, server-issued `vaa` token which
 * is validated against the sessions table.
 */
export function middleware(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("vaa");
  if (token && TOKEN_RE.test(token)) {
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-vaa-token", token);
    requestHeaders.set("cookie", `vaa_session=${token}`);

    const res = NextResponse.next({ request: { headers: requestHeaders } });
    try {
      res.cookies.set("vaa_session", token, {
        httpOnly: true,
        path: "/",
        secure: true,
        sameSite: "none",
        partitioned: true,
      });
    } catch {
      // Cookie may be rejected by the embedded webview; the header fallback
      // above is what keeps the request authenticated.
    }
    return res;
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:png|jpg|jpeg|gif|svg|ico|css|js|woff|woff2|ttf)$).*)",
  ],
};
