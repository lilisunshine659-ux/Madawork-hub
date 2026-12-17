"use client";

import { useEffect } from "react";

const STORAGE_KEY = "vaa_token";

/**
 * Keeps the cookie-free `?vaa=<token>` session alive inside embedded previews
 * that block cookies: remembers the token, carries it on same-origin fetches
 * (Next/RSC navigations and Server Actions), link clicks and form submits.
 * In a normal browser login there is no `vaa` token and this does nothing.
 */
export function AuthCarrier() {
  useEffect(() => {
    try {
      const current = new URL(window.location.href);
      const fromUrl = current.searchParams.get("vaa");
      if (fromUrl) window.sessionStorage.setItem(STORAGE_KEY, fromUrl);
      const token = fromUrl ?? window.sessionStorage.getItem(STORAGE_KEY);
      if (!token) return;

      const withToken = (raw: string): string | null => {
        try {
          const u = new URL(raw, window.location.href);
          if (u.origin !== window.location.origin) return null;
          if (!u.searchParams.has("vaa")) u.searchParams.set("vaa", token);
          return u.toString();
        } catch {
          return null;
        }
      };

      const onClick = (event: MouseEvent) => {
        const target = event.target as Element | null;
        const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
        if (!anchor) return;
        const next = withToken(anchor.href);
        if (next) anchor.setAttribute("href", next);
      };

      const onSubmit = (event: SubmitEvent) => {
        const form = event.target as HTMLFormElement | null;
        if (!form || form.tagName !== "FORM") return;
        const action = form.getAttribute("action") ?? window.location.pathname;
        const next = withToken(new URL(action, window.location.href).toString());
        if (next) form.setAttribute("action", next);
      };

      document.addEventListener("click", onClick, true);
      document.addEventListener("submit", onSubmit, true);

      const originalFetch = window.fetch.bind(window);
      window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
        try {
          if (typeof input === "string") {
            const next = withToken(input);
            if (next) input = next;
          } else if (input instanceof URL) {
            const next = withToken(input.toString());
            if (next) input = new URL(next);
          } else if (input instanceof Request) {
            const next = withToken(input.url);
            if (next) input = new Request(next, input);
          }
        } catch {
          // Never break the original request.
        }
        return originalFetch(input as RequestInfo, init);
      };

      return () => {
        document.removeEventListener("click", onClick, true);
        document.removeEventListener("submit", onSubmit, true);
        window.fetch = originalFetch;
      };
    } catch {
      // Storage/fetch unavailable: standard cookie auth still applies.
    }
  }, []);

  return null;
}
