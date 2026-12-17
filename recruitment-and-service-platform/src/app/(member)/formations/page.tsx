import type { Metadata } from "next";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { formations } from "@/db/schema";
import { Icon } from "@/components/Icon";
import { Empty, PageHeader } from "@/components/ui";
import { hasAccess, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";

export const metadata: Metadata = { title: "Formations" };

export default async function FormationsPage() {
  const user = await requireUser();
  const { t } = await getT();
  const access = hasAccess(user);
  const rows = await db
    .select({
      id: formations.id,
      title: formations.title,
      summary: formations.summary,
      isFree: formations.isFree,
    })
    .from(formations)
    .orderBy(desc(formations.createdAt));

  return (
    <>
      <PageHeader title={t.formationsTitle} intro={t.formationsIntro} />
      {rows.length === 0 ? (
        <Empty>{t.formationsEmpty}</Empty>
      ) : (
        <ul className="space-y-3">
          {rows.map((f) => (
            <li key={f.id}>
              <Link href={`/formations/${f.id}`} className="card block p-4 transition-colors hover:border-ink">
                {!access && (
                  <span className="mb-2 flex">
                    {f.isFree ? (
                      <span className="tag bg-leaf-tint text-leaf-deep">{t.free}</span>
                    ) : (
                      <span className="tag bg-gold-tint text-ink">
                        <Icon name="lock" className="size-3" /> {t.premium}
                      </span>
                    )}
                  </span>
                )}
                <h2 className="text-lg font-bold leading-snug">{f.title}</h2>
                <p className="mt-1 text-[15px] text-ink/80">{f.summary}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-leaf">
                  {t.formationRead} <Icon name="arrow" className="size-4" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
