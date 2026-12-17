import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { offers } from "@/db/schema";
import { Icon } from "@/components/Icon";
import { Empty, PageHeader, PlatformTag } from "@/components/ui";
import { hasAccess, requireUser } from "@/lib/auth";
import { fill } from "@/lib/dict";
import { PLATFORMS, dayKey, formatDay } from "@/lib/format";
import { getT } from "@/lib/i18n";

export const metadata: Metadata = { title: "Offres" };

export default async function OffersPage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string }>;
}) {
  const user = await requireUser();
  const { t, locale } = await getT();
  const { p } = await searchParams;
  const platform = PLATFORMS.find((x) => x.id === p)?.id;
  const access = hasAccess(user);

  const rows = await db
    .select({
      id: offers.id,
      title: offers.title,
      platform: offers.platform,
      agencyName: offers.agencyName,
      pay: offers.pay,
      summary: offers.summary,
      isFree: offers.isFree,
      isOpen: offers.isOpen,
      publishedAt: offers.publishedAt,
    })
    .from(offers)
    .where(platform ? eq(offers.platform, platform) : undefined)
    .orderBy(desc(offers.publishedAt))
    .limit(80);

  // One "bulletin" per calendar day (Madagascar time).
  const days: { key: string; date: Date; items: typeof rows }[] = [];
  for (const row of rows) {
    const key = dayKey(row.publishedAt);
    const last = days[days.length - 1];
    if (last?.key === key) last.items.push(row);
    else days.push({ key, date: row.publishedAt, items: [row] });
  }
  const todayKey = dayKey(new Date());

  const chip = (active: boolean) =>
    `shrink-0 rounded-full border px-3.5 py-2 text-sm font-semibold ${
      active ? "border-ink bg-ink text-white" : "border-line bg-card text-ink hover:border-ink"
    }`;

  return (
    <>
      <PageHeader eyebrow={formatDay(new Date(), locale)} title={t.offersTitle} intro={t.offersIntro} />

      {!access && (
        <Link
          href="/compte#premium"
          className="mb-5 flex items-start gap-3 rounded-xl border border-gold bg-gold-tint p-3.5 text-[15px] font-medium"
        >
          <Icon name="lock" className="mt-0.5 size-5" />
          <span className="min-w-0 flex-1">
            {t.freeBanner}
            <span className="mt-1.5 flex items-center gap-1.5 font-bold underline underline-offset-4">
              {t.unlock} <Icon name="arrow" className="size-4" />
            </span>
          </span>
        </Link>
      )}

      <nav className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1">
        <Link href="/offres" className={chip(!platform)}>
          {t.all}
        </Link>
        {PLATFORMS.map((x) => (
          <Link key={x.id} href={`/offres?p=${x.id}`} className={chip(platform === x.id)}>
            {x.id === "other" ? t.other : x.label}
          </Link>
        ))}
      </nav>

      {days.length === 0 ? (
        <Empty>{platform ? t.offersEmptyFilter : t.offersEmpty}</Empty>
      ) : (
        <div className="space-y-8">
          {days.map((day) => (
            <section key={day.key}>
              <h2 className="flex items-baseline justify-between gap-3 border-b-2 border-ink pb-2">
                <span className="text-lg font-bold">
                  {day.key === todayKey && <span className="text-leaf">{t.today} · </span>}
                  {formatDay(day.date, locale)}
                </span>
                <span className="shrink-0 whitespace-nowrap font-mono text-xs font-bold uppercase tracking-wider text-muted">
                  {day.items.length === 1 ? t.offerCount1 : fill(t.offerCountN, { n: day.items.length })}
                </span>
              </h2>
              <ul className="mt-3 space-y-3">
                {day.items.map((o) => (
                  <li key={o.id}>
                    <Link
                      href={`/offres/${o.id}`}
                      className={`card block p-4 transition-colors hover:border-ink ${
                        o.isOpen ? "" : "opacity-60"
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <PlatformTag id={o.platform} other={t.other} />
                        {!o.isOpen && <span className="tag bg-line text-ink">{t.closed}</span>}
                        {!access && (
                          <span className="ml-auto">
                            {o.isFree ? (
                              <span className="tag bg-leaf-tint text-leaf-deep">{t.free}</span>
                            ) : (
                              <span className="tag bg-gold-tint text-ink">
                                <Icon name="lock" className="size-3" /> {t.premium}
                              </span>
                            )}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2.5 text-lg font-bold leading-snug">{o.title}</h3>
                      {(o.agencyName || o.pay) && (
                        <p className="mt-1 text-sm text-muted">
                          {[o.agencyName, o.pay].filter(Boolean).join(" · ")}
                        </p>
                      )}
                      <p className="mt-2 line-clamp-2 text-[15px] text-ink/80">{o.summary}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
