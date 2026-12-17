import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { cvRequests, payments, reports } from "@/db/schema";
import { NavLinks, type NavItem } from "@/components/NavLinks";
import { requireAdmin } from "@/lib/auth";
import { SITE_NAME } from "@/lib/dict";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const [[pay], [cv], [rep]] = await Promise.all([
    db.select({ c: count() }).from(payments).where(eq(payments.status, "pending")),
    db.select({ c: count() }).from(cvRequests).where(eq(cvRequests.status, "new")),
    db.select({ c: count() }).from(reports).where(eq(reports.status, "new")),
  ]);

  const items: NavItem[] = [
    { href: "/admin", label: "Tableau de bord" },
    { href: "/admin/offres", label: "Offres" },
    { href: "/admin/agences", label: "Agences" },
    { href: "/admin/liens", label: "Sites" },
    { href: "/admin/formations", label: "Formations" },
    { href: "/admin/paiements", label: "Paiements", badge: pay.c },
    { href: "/admin/cv", label: "CV", badge: cv.c },
    { href: "/admin/signalements", label: "Signalements", badge: rep.c },
    { href: "/admin/membres", label: "Membres" },
    { href: "/admin/reglages", label: "Réglages" },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 bg-ink text-white">
        <div className="mx-auto flex h-12 max-w-5xl items-center gap-2.5 px-4">
          <span className="truncate font-display font-extrabold">{SITE_NAME}</span>
          <span className="tag bg-gold text-ink">Admin</span>
          <Link href="/offres" className="ml-auto shrink-0 text-sm font-semibold underline underline-offset-4">
            Voir le site
          </Link>
        </div>
        <NavLinks variant="tabs" items={items} />
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 py-6 pb-16">{children}</main>
    </>
  );
}
