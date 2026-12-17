import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { offers } from "@/db/schema";
import { Icon, type IconName } from "@/components/Icon";
import { SiteHeader } from "@/components/SiteHeader";
import { ExternalLink, PlatformTag } from "@/components/ui";
import { getUser } from "@/lib/auth";
import { SITE_NAME } from "@/lib/dict";
import { ariary, formatDay } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";

export default async function HomePage() {
  const [{ t, locale }, user, s, latest] = await Promise.all([
    getT(),
    getUser(),
    getSettings(),
    db
      .select({
        id: offers.id,
        title: offers.title,
        platform: offers.platform,
        isFree: offers.isFree,
      })
      .from(offers)
      .where(eq(offers.isOpen, true))
      .orderBy(desc(offers.publishedAt))
      .limit(5),
  ]);

  const cta = user
    ? { href: "/offres", label: t.heroCtaMember }
    : { href: "/inscription", label: t.heroCta };

  const inside: { icon: IconName; title: string; text: string }[] = [
    { icon: "briefcase", title: t.in1Title, text: t.in1Text },
    { icon: "shield", title: t.in2Title, text: t.in2Text },
    { icon: "coins", title: t.in3Title, text: t.in3Text },
    { icon: "book", title: t.in4Title, text: t.in4Text },
    { icon: "file", title: t.in5Title, text: t.in5Text },
  ];

  const steps = [
    { title: t.how1Title, text: t.how1Text },
    { title: t.how2Title, text: t.how2Text },
    { title: t.how3Title, text: t.how3Text },
  ];

  return (
    <>
      <SiteHeader />
      {/* Clip on x: the stamp scales in from 170% right next to the screen edge. */}
      <main className="overflow-x-clip">
        {/* Hero: the promise, with today's real bulletin as the visual */}
        <section className="mx-auto grid max-w-5xl gap-12 px-4 pb-16 pt-10 md:grid-cols-[1.1fr_0.9fr] md:items-center md:pb-24 md:pt-16">
          <div className="min-w-0">
            <p className="eyebrow">{t.heroEyebrow}</p>
            <h1 className="mt-4 text-[clamp(2.3rem,9.5vw,4.25rem)] font-extrabold leading-[0.98] tracking-tight">
              {t.heroTitleA} <span className="text-leaf">{t.heroTitleB}</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">{t.heroText}</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link href={cta.href} className="btn btn-primary px-6 py-3 text-base">
                {cta.label}
                <Icon name="arrow" className="size-4" />
              </Link>
              {!user && (
                <Link href="/connexion" className="btn btn-ghost px-6 py-3 text-base">
                  {t.heroLogin}
                </Link>
              )}
            </div>
          </div>

          <div className="relative min-w-0">
            <div className="card overflow-hidden shadow-[0_24px_48px_-28px_rgba(15,30,24,0.45)]">
              <div className="flex items-baseline justify-between gap-3 bg-ink px-4 py-3.5 text-white">
                <span className="font-mono text-xs font-bold uppercase tracking-[0.16em]">
                  {t.bulletin}
                </span>
                <span className="font-mono text-xs text-white/80">
                  {formatDay(new Date(), locale)}
                </span>
              </div>
              {latest.length > 0 ? (
                <ul className="divide-y divide-line">
                  {latest.map((o) => (
                    <li key={o.id}>
                      <Link
                        href={`/offres/${o.id}`}
                        className="flex items-center gap-3 px-4 py-3.5 hover:bg-paper"
                      >
                        <PlatformTag id={o.platform} other={t.other} />
                        <span className="min-w-0 flex-1 truncate font-semibold">{o.title}</span>
                        <Icon name={o.isFree ? "arrow" : "lock"} className="size-4 text-muted" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-4 py-10 text-muted">{t.bulletinEmpty}</p>
              )}
              <Link
                href={cta.href}
                className="flex items-center justify-between gap-3 border-t border-line px-4 py-3.5 text-sm font-semibold text-leaf hover:bg-paper"
              >
                {user ? t.bulletinAll : cta.label}
                <Icon name="arrow" className="size-4" />
              </Link>
            </div>
            <span className="stamp stamp-in absolute -top-5 right-4 text-leaf">
              <Icon name="check" className="size-3.5" /> {t.verified}
            </span>
          </div>
        </section>

        {/* Why */}
        <section className="bg-ink text-white">
          <div className="mx-auto max-w-5xl px-4 py-14 md:py-20">
            <h2 className="max-w-3xl text-3xl font-extrabold leading-[1.08] tracking-tight md:text-5xl">
              {t.whyTitle}
            </h2>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/80">{t.whyText}</p>
          </div>
        </section>

        {/* What's inside */}
        <section className="mx-auto max-w-5xl px-4 py-14 md:py-20">
          <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">{t.insideTitle}</h2>
          <ul className="mt-6 grid gap-x-10 md:grid-cols-2">
            {inside.map((item) => (
              <li key={item.title} className="flex gap-4 border-t border-line py-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-leaf-tint text-leaf-deep">
                  <Icon name={item.icon} />
                </span>
                <div>
                  <h3 className="text-lg font-bold leading-snug">{item.title}</h3>
                  <p className="mt-1 text-muted">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* How access works + price */}
        <section className="border-y border-line bg-card">
          <div className="mx-auto grid max-w-5xl gap-10 px-4 py-14 md:grid-cols-[1.3fr_0.7fr] md:py-20">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">{t.howTitle}</h2>
              <ol className="mt-6 space-y-6">
                {steps.map((step, i) => (
                  <li key={step.title} className="flex gap-4">
                    <span className="font-mono text-sm font-bold text-leaf">0{i + 1}</span>
                    <div>
                      <h3 className="text-lg font-bold leading-snug">{step.title}</h3>
                      <p className="mt-1 text-muted">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="self-start rounded-xl border border-gold bg-gold-tint p-5">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.14em]">{t.priceLabel}</p>
              {s.plans.length > 0 ? (
                <ul className="mt-3 space-y-3">
                  {s.plans.map((p) => (
                    <li key={p.days}>
                      <span className="block font-display text-3xl font-extrabold leading-none">
                        {ariary(p.price)}
                      </span>
                      <span className="text-sm text-ink/80">{p.days === 30 ? t.per30 : t.per90}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-[15px] text-ink/80">{t.priceSoon}</p>
              )}
              {s.methods.length > 0 && (
                <p className="mt-4 text-sm font-semibold">{s.methods.map((m) => m.label).join(" · ")}</p>
              )}
              <Link href={cta.href} className="btn btn-gold mt-5 w-full">
                {cta.label}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-5xl px-4 py-10">
        <p className="font-display text-lg font-extrabold">{SITE_NAME}</p>
        <p className="mt-1 text-muted">{t.tagline}</p>
        <p className="mt-4 flex max-w-xl items-start gap-2 text-sm font-medium">
          <Icon name="alert" className="mt-0.5 size-4 text-alert" />
          {t.footer}
        </p>
        {s.raw.support_url && (
          <div className="mt-4">
            <ExternalLink href={s.raw.support_url} className="btn btn-ghost btn-sm">
              {t.support}
            </ExternalLink>
          </div>
        )}
      </footer>
    </>
  );
}
