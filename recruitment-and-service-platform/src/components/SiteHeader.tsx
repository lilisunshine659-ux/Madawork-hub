import Link from "next/link";
import { getUser } from "@/lib/auth";
import { LOCALES, SITE_NAME, type Dict } from "@/lib/dict";
import { getT } from "@/lib/i18n";
import { Icon } from "./Icon";
import { NavLinks, type NavItem } from "./NavLinks";

export function memberNav(t: Dict): NavItem[] {
  return [
    { href: "/offres", label: t.navOffers, icon: "briefcase" },
    { href: "/agences", label: t.navAgencies, icon: "shield" },
    { href: "/gagner", label: t.navEarn, icon: "coins" },
    { href: "/formations", label: t.navFormations, icon: "book" },
    { href: "/cv", label: t.navCv, icon: "file" },
  ];
}

export async function SiteHeader({ nav = false }: { nav?: boolean }) {
  const [{ t, locale }, user] = await Promise.all([getT(), getUser()]);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
        <Link
          href={user ? "/offres" : "/"}
          className="flex min-w-0 items-center gap-2 font-display text-[15px] font-extrabold tracking-tight sm:text-lg"
        >
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-leaf text-white">
            <Icon name="check" className="size-4" />
          </span>
          <span className="truncate">{SITE_NAME}</span>
        </Link>

        {nav && user && <NavLinks variant="top" items={memberNav(t)} />}

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <form
            action="/api/lang"
            method="post"
            className="flex overflow-hidden rounded-md border border-line bg-card font-mono text-xs font-bold"
          >
            {LOCALES.map((l) => (
              <button
                key={l}
                type="submit"
                name="lang"
                value={l}
                aria-pressed={l === locale}
                aria-label={l === "fr" ? "Français" : "Malagasy"}
                className={`min-h-9 cursor-pointer px-2.5 uppercase ${
                  l === locale ? "bg-ink text-white" : "text-muted hover:text-ink"
                }`}
              >
                {l}
              </button>
            ))}
          </form>

          {user ? (
            <>
              {user.role === "admin" && (
                <Link href="/admin" className="btn btn-ghost btn-sm hidden sm:inline-flex">
                  Admin
                </Link>
              )}
              <Link href="/compte" aria-label={t.navAccount} className="btn btn-ghost btn-sm">
                <Icon name="user" className="size-[18px]" />
                <span className="hidden sm:inline">{t.navAccount}</span>
              </Link>
            </>
          ) : (
            <>
              <Link href="/connexion" className="btn btn-ghost btn-sm">
                {t.navLogin}
              </Link>
              <Link href="/inscription" className="btn btn-primary btn-sm hidden sm:inline-flex">
                {t.navRegister}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
