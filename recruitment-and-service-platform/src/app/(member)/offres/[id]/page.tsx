import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { offers } from "@/db/schema";
import { Icon } from "@/components/Icon";
import { ExternalLink, LockPanel, PlatformTag } from "@/components/ui";
import { hasAccess, requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { getT } from "@/lib/i18n";

export default async function OfferPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { t, locale } = await getT();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();

  const [offer] = await db.select().from(offers).where(eq(offers.id, id)).limit(1);
  if (!offer) notFound();
  const unlocked = hasAccess(user) || offer.isFree;

  return (
    <article>
      <Link href="/offres" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <Icon name="arrow" className="size-4 rotate-180" /> {t.back}
      </Link>

      <div className="mt-5 flex items-start justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <PlatformTag id={offer.platform} other={t.other} />
          {!offer.isOpen && <span className="tag bg-line text-ink">{t.closed}</span>}
        </div>
        <span className="stamp shrink-0 text-leaf">
          <Icon name="check" className="size-3.5" /> {t.verified}
        </span>
      </div>

      <h1 className="mt-4 text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-4xl">
        {offer.title}
      </h1>
      <p className="mt-2 font-mono text-xs uppercase tracking-wider text-muted">
        {t.publishedOn} {formatDate(offer.publishedAt, locale)}
      </p>

      {(offer.agencyName || offer.pay) && (
        <dl className="mt-5 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2">
          {offer.agencyName && (
            <div className="bg-card p-3.5">
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{t.offerAgency}</dt>
              <dd className="mt-0.5 font-semibold">{offer.agencyName}</dd>
            </div>
          )}
          {offer.pay && (
            <div className="bg-card p-3.5">
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{t.offerPay}</dt>
              <dd className="mt-0.5 font-semibold">{offer.pay}</dd>
            </div>
          )}
        </dl>
      )}

      <p className="mt-5 text-lg leading-relaxed">{offer.summary}</p>

      {!offer.isOpen && <p className="notice mt-5 bg-line text-ink">{t.offerClosedNote}</p>}

      <div className="mt-6">
        {unlocked ? (
          <>
            {offer.description && (
              <>
                <h2 className="text-xl font-bold">{t.offerDetails}</h2>
                <p className="mt-2 whitespace-pre-line break-words leading-relaxed">{offer.description}</p>
              </>
            )}
            {offer.contactUrl && offer.isOpen && (
              <div className="mt-6">
                <ExternalLink href={offer.contactUrl} className="btn btn-primary w-full px-6 py-3 text-base sm:w-auto">
                  {t.offerContact}
                </ExternalLink>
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
