import type { ReactNode } from "react";
import { NavLinks } from "@/components/NavLinks";
import { SiteHeader, memberNav } from "@/components/SiteHeader";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";

export default async function MemberLayout({ children }: { children: ReactNode }) {
  await requireUser();
  const { t } = await getT();
  return (
    <>
      <SiteHeader nav />
      <main className="mx-auto w-full max-w-3xl px-4 pb-28 pt-7 md:pb-16">{children}</main>
      <NavLinks variant="bottom" items={memberNav(t)} />
    </>
  );
}
