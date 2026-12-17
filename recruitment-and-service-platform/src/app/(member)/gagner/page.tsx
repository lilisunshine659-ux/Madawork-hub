import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { earnLinks } from "@/db/schema";
import { Icon } from "@/components/Icon";
import { Empty, ExternalLink, LockPanel, PageHeader } from "@/components/ui";
import { hasAccess, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";

export const metadata: Metadata = { title: "Gagner de l'argent" };

export default async function EarnPage() {
  const user = await requireUser();
  const { t } = await getT();
  const access = hasAccess(user);
  const rows = await db.select().from(earnLinks).orderBy(desc(earnLinks.createdAt));
  const hasLocked = !access && rows.some((r) => !r.isFree);

  return (
    <>
      <PageHeader title={t.earnTitle} intro={t.earnIntro} />

      <p className="mb-5 flex items-start gap-2 rounded-xl border border-line bg-card p-3.5 text-sm font-medium">
        <Icon name="alert" className="mt-0.5 size-4 text-alert" />
        {t.earnWarn}
      </p>

      {rows.length === 0 ? (
        <Empty>{t.earnEmpty}</Empty>
      ) : (
        <ul className="space-y-3">
          {rows.map((link) => {
            const unlocked = access || link.isFree;
            return (
              <li key={link.id} className="card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  {link.category && <span className="tag bg-ink text-white">{link.category}</span>}
                  {!access && link.isFree && (
                    <span className="tag bg-leaf-tint text-leaf-deep">{t.free}</span>
                  )}
                </div>
                <h2 className="mt-2 text-lg font-bold leading-snug">{link.name}</h2>
                {link.description && (
                  <p className="mt-1 whitespace-pre-line break-words text-[15px] text-ink/80">
                    {link.description}
                  </p>
                )}
                <div className="mt-3">
                  {unlocked ? (
                    <ExternalLink href={link.url} className="btn btn-primary btn-sm">
                      {t.earnOpen}
                    </ExternalLink>
                  ) : (
                    <p className="flex items-center gap-2 text-sm text-muted">
                      <Icon name="lock" className="size-4" /> {t.lockedTitle}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {hasLocked && (
        <div className="mt-5">
          <LockPanel title={t.lockedTitle} text={t.lockedText} cta={t.unlock} />
        </div>
      )}
    </>
  );
}
