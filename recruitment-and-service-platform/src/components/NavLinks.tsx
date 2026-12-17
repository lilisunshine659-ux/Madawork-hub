"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./Icon";

export type NavItem = { href: string; label: string; icon?: IconName; badge?: number };

export function NavLinks({
  items,
  variant,
}: {
  items: NavItem[];
  variant: "top" | "bottom" | "tabs";
}) {
  const path = usePathname();
  const tabsRef = useRef<HTMLElement>(null);

  // On phones the admin tabs scroll sideways: keep the current one in view.
  useEffect(() => {
    const nav = tabsRef.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && current) {
      nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.clientWidth) / 2;
    }
  }, [path]);
  const isActive = (href: string) =>
    href === "/admin" ? path === href : path === href || path.startsWith(`${href}/`);

  if (variant === "bottom") {
    return (
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul
          className="mx-auto grid max-w-lg"
          style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
        >
          {items.map((item) => {
            const active = isActive(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-16 flex-col items-center justify-center gap-1 border-t-2 px-0.5 text-center text-[11px] font-semibold leading-none ${
                    active ? "border-leaf text-leaf" : "border-transparent text-muted"
                  }`}
                >
                  {item.icon && <Icon name={item.icon} className="size-[22px]" />}
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  if (variant === "tabs") {
    return (
      <nav ref={tabsRef} className="relative mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3 pb-2">
        {items.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-sm font-semibold ${
                active ? "bg-white text-ink" : "text-white/75 hover:text-white"
              }`}
            >
              {item.label}
              {!!item.badge && (
                <span className="rounded-full bg-gold px-1.5 py-0.5 font-mono text-[11px] leading-none text-ink">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="hidden items-center gap-1 md:flex">
      {items.map((item) => {
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-md px-2.5 py-2 text-sm font-semibold ${
              active ? "bg-leaf-tint text-leaf-deep" : "text-muted hover:text-ink"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
