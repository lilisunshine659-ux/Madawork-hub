import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { formations } from "@/db/schema";
import { Icon } from "@/components/Icon";
import { ExternalLink, LockPanel } from "@/components/ui";
import { hasAccess, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";

export default async function FormationPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { t } = await getT();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();

  const [formation] = await db.select().from(formations).where(eq(formations.id, id)).limit(1);
  if (!formation) notFound();
  const unlocked = hasAccess(user) || formation.isFree;

  return (
    <article>
      <Link href="/formations" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <Icon name="arrow" className="size-4 rotate-180" /> {t.back}
      </Link>
      <p className="eyebrow mt-5">{t.formationsTitle}</p>
      <h1 className="mt-2 text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-4xl">
        {formation.title}
      </h1>
      <p className="mt-3 text-lg leading-relaxed text-muted">{formation.summary}</p>

      <div className="mt-6">
        {unlocked ? (
          <>
            {formation.content && (
              <div className="whitespace-pre-line break-words text-[17px] leading-[1.7]">
                {formation.content}
              </div>
            )}
            {formation.linkUrl && (
              <div className="mt-6">
                <ExternalLink href={formation.linkUrl}>{t.formationLink}</ExternalLink>
              </div>
            )}
          </>
        ) : (
          <LockPanel title={t.lockedTitle} text={t.lockedText} cta={t.unlock} />
        )}
      </div>
    </article>
  );
}
