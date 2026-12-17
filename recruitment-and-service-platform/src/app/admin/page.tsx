import Link from "next/link";
import { count, desc, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { agencies, cvRequests, offers, payments, reports, users } from "@/db/schema";
import { AdminTitle } from "@/components/admin";
import { Icon } from "@/components/Icon";
import { requireAdmin } from "@/lib/auth";
import { dayKey, formatDay } from "@/lib/format";
import { getSettings } from "@/lib/settings";

export default async function AdminHome() {
  await requireAdmin();
  const now = new Date();
  const [[members], [premium], [pay], [cv], [rep], [offerTotal], [trusted], recent, s] =
    await Promise.all([
      db.select({ c: count() }).from(users),
      db.select({ c: count() }).from(users).where(gt(users.premiumUntil, now)),
      db.select({ c: count() }).from(payments).where(eq(payments.status, "pending")),
      db.select({ c: count() }).from(cvRequests).where(eq(cvRequests.status, "new")),
      db.select({ c: count() }).from(reports).where(eq(reports.status, "new")),
      db.select({ c: count() }).from(offers),
      db.select({ c: count() }).from(agencies).where(eq(agencies.status, "trusted")),
      db
        .select({ publishedAt: offers.publishedAt })
        .from(offers)
        .orderBy(desc(offers.publishedAt))
        .limit(100),
      getSettings(),
    ]);

  const today = dayKey(now);
  const todayOffers = recent.filter((r) => dayKey(r.publishedAt) === today).length;

  const setup = [
    { done: s.plans.length > 0, label: "Fixer le tarif de l'abonnement", href: "/admin/reglages" },
    { done: s.methods.length > 0, label: "Ajouter au moins un numéro Mobile Money", href: "/admin/reglages" },
    { done: offerTotal.c > 0, label: "Publier une première offre", href: "/admin/offres" },
    { done: trusted.c > 0, label: "Ajouter une première agence fiable", href: "/admin/agences" },
  ];
  const setupLeft = setup.filter((x) => !x.done).length;

  const todo = [
    { n: pay.c, label: "paiement(s) à vérifier", href: "/admin/paiements" },
    { n: cv.c, label: "demande(s) de CV à traiter", href: "/admin/cv" },
    { n: rep.c, label: "signalement(s) à examiner", href: "/admin/signalements" },
  ].filter((x) => x.n > 0);

  const stats = [
    { label: "Offres aujourd'hui", value: todayOffers },
    { label: "Offres au total", value: offerTotal.c },
    { label: "Membres", value: members.c },
    { label: "Premium actifs", value: premium.c },
  ];

  return (
    <>
      <AdminTitle title="Tableau de bord" intro={formatDay(now, "fr")} />

      {setupLeft > 0 && (
        <section className="mb-6 rounded-xl border border-gold bg-gold-tint p-4 sm:p-5">
          <h2 className="text-lg font-bold">Mise en route : {setupLeft} étape(s) restante(s)</h2>
          <p className="mt-1 text-[15px] text-ink/80">
            Tant que le tarif et un numéro Mobile Money ne sont pas renseignés, les membres ne
            peuvent pas payer.
          </p>
          <ul className="mt-3 space-y-1">
            {setup.map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  className="flex min-h-11 items-center gap-3 rounded-lg px-2 font-medium hover:bg-white/60"
                >
                  <span
                    className={`grid size-6 shrink-0 place-items-center rounded-full border-2 ${
                      item.done ? "border-leaf bg-leaf text-white" : "border-ink/40"
                    }`}
                  >
                    {item.done && <Icon name="check" className="size-3.5" />}
                  </span>
                  <span className={item.done ? "text-ink/60 line-through" : ""}>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mb-6">
        <h2 className="border-b-2 border-ink pb-2 text-lg font-bold">À traiter</h2>
        {todo.length === 0 ? (
          <p className="mt-3 text-muted">Rien à traiter pour le moment.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {todo.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="card flex items-center gap-3 p-3.5 hover:border-ink">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gold font-mono font-bold">
                    {item.n}
                  </span>
                  <span className="flex-1 font-semibold">{item.label}</span>
                  <Icon name="arrow" className="size-4 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-card p-4">
            <dt className="text-sm font-medium text-muted">{stat.label}</dt>
            <dd className="mt-1 font-display text-3xl font-extrabold leading-none">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6">
        <Link href="/admin/offres" className="btn btn-primary">
          Publier une offre <Icon name="arrow" className="size-4" />
        </Link>
      </div>
    </>
  );
}
