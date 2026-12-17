import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { changePassword } from "@/app/actions/auth";
import { submitPayment } from "@/app/actions/member";
import { ActionForm } from "@/components/ActionForm";
import { Icon } from "@/components/Icon";
import { MemberDevices } from "@/components/MemberDevices";
import { ExternalLink, Field, PageHeader, Select } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { fill, type Dict } from "@/lib/dict";
import { ariary, formatDate, isFuture } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { PAYMENT_METHODS, getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Compte" };

function paymentTag(status: string, t: Dict) {
  if (status === "approved") return { label: t.stApproved, className: "bg-leaf-tint text-leaf-deep" };
  if (status === "rejected") return { label: t.stRejected, className: "bg-alert-tint text-alert" };
  return { label: t.stPending, className: "bg-gold-tint text-ink" };
}

export default async function AccountPage() {
  const user = await requireUser();
  const [{ t, locale }, s] = await Promise.all([getT(), getSettings()]);
  const mine = await db
    .select()
    .from(payments)
    .where(eq(payments.userId, user.id))
    .orderBy(desc(payments.createdAt))
    .limit(20);

  const pending = mine.find((p) => p.status === "pending");
  const isAdmin = user.role === "admin";
  const premium = isFuture(user.premiumUntil);
  const methodLabel = (id: string) => PAYMENT_METHODS.find((m) => m.id === id)?.label ?? id;

  return (
    <>
      <PageHeader title={t.accountTitle} intro={`${user.name} · ${user.email}`} />

      {/* Status */}
      <section
        className={`rounded-xl border p-4 sm:p-5 ${
          premium || isAdmin ? "border-leaf bg-leaf-tint" : "border-line bg-card"
        }`}
      >
        {isAdmin ? (
          <>
            <p className="font-display text-xl font-extrabold">{t.subAdmin}</p>
            <Link href="/admin" className="btn btn-primary mt-3">
              {t.adminLink} <Icon name="arrow" className="size-4" />
            </Link>
          </>
        ) : premium && user.premiumUntil ? (
          <>
            <p className="flex items-center gap-2 font-display text-xl font-extrabold text-leaf-deep">
              <Icon name="check" /> {t.subActive}
            </p>
            <p className="mt-1 font-medium">
              {fill(t.subUntil, { date: formatDate(user.premiumUntil, locale) })}
            </p>
          </>
        ) : (
          <>
            <p className="font-display text-xl font-extrabold">{t.subFree}</p>
            <p className="mt-1 text-[15px] text-muted">{t.subFreeText}</p>
          </>
        )}
      </section>

      {/* Payment */}
      {!isAdmin && (
        <section id="premium" className="mt-8 scroll-mt-20">
          <h2 className="border-b-2 border-ink pb-2 text-xl font-bold">
            {premium ? t.payRenew : t.payTitle}
          </h2>

          {pending ? (
            <div className="mt-4 rounded-xl border border-gold bg-gold-tint p-4">
              <p className="font-display text-lg font-bold">{t.payPending}</p>
              <p className="mt-1 text-[15px] text-ink/80">{t.payPendingText}</p>
              <p className="mt-3 font-mono text-sm">
                {ariary(pending.amount)} · {fill(t.daysN, { n: pending.days })} ·{" "}
                {methodLabel(pending.method)} · {pending.reference}
              </p>
            </div>
          ) : !s.payOpen ? (
            <p className="mt-4 rounded-xl border border-dashed border-line px-4 py-6 text-muted">
              {t.payClosed}
            </p>
          ) : (
            <ActionForm
              action={submitPayment}
              submitLabel={t.paySubmit}
              pendingLabel={t.sending}
              className="mt-4 grid gap-6"
              submitClassName="btn btn-primary w-full sm:w-auto"
            >
              <fieldset>
                <legend className="label">
                  <span className="mr-2 font-mono text-leaf">01</span>
                  {t.payStep1}
                </legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {s.plans.map((plan, i) => (
                    <label
                      key={plan.days}
                      className="flex cursor-pointer items-center gap-3 rounded-lg border border-line bg-card p-3.5 has-[:checked]:border-leaf has-[:checked]:bg-leaf-tint"
                    >
                      <input
                        type="radio"
                        name="days"
                        value={plan.days}
                        defaultChecked={i === 0}
                        required
                        className="size-5 accent-leaf"
                      />
                      <span>
                        <span className="block font-display text-xl font-extrabold leading-tight">
                          {ariary(plan.price)}
                        </span>
                        <span className="text-sm text-muted">{fill(t.daysN, { n: plan.days })}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <p className="label">
                  <span className="mr-2 font-mono text-leaf">02</span>
                  {t.payStep2}
                </p>
                <p className="text-sm text-muted">{t.payStep2Text}</p>
                <ul className="mt-2 divide-y divide-line rounded-lg border border-line bg-card">
                  {s.methods.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-3 px-3.5 py-3">
                      <span className="font-semibold">{m.label}</span>
                      <span className="select-all font-mono text-lg font-bold">{m.number}</span>
                    </li>
                  ))}
                </ul>
                {s.raw.payee_name && (
                  <p className="mt-2 text-sm">
                    <span className="text-muted">{t.payName} : </span>
                    <span className="font-semibold">{s.raw.payee_name}</span>
                  </p>
                )}
              </div>

              <div className="grid gap-4">
                <p className="label !mb-0">
                  <span className="mr-2 font-mono text-leaf">03</span>
                  {t.payStep3}
                </p>
                <Select
                  label={t.payMethod}
                  name="method"
                  options={s.methods.map((m) => ({ value: m.id, label: m.label }))}
                />
                <Field
                  label={t.payPhone}
                  name="senderPhone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  minLength={6}
                  maxLength={30}
                />
                <Field
                  label={t.payRef}
                  name="reference"
                  hint={t.payRefHint}
                  required
                  minLength={4}
                  maxLength={60}
                  autoCapitalize="characters"
                />
              </div>
            </ActionForm>
          )}
        </section>
      )}

      {mine.length > 0 && (
        <section className="mt-8">
          <h2 className="border-b-2 border-ink pb-2 text-xl font-bold">{t.payHistory}</h2>
          <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-card">
            {mine.map((p) => {
              const tag = paymentTag(p.status, t);
              return (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <p className="font-semibold">
                      {ariary(p.amount)} · {fill(t.daysN, { n: p.days })}
                    </p>
                    <p className="font-mono text-xs text-muted">
                      {formatDate(p.createdAt, locale)} · {methodLabel(p.method)} · {p.reference}
                    </p>
                  </div>
                  <span className={`tag ${tag.className}`}>{tag.label}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <MemberDevices />

      <section className="card mt-8 p-4 sm:p-5">
        <h2 className="text-xl font-bold">{t.pwTitle}</h2>
        <ActionForm
          action={changePassword}
          submitLabel={t.pwSubmit}
          pendingLabel={t.sending}
          resetOnSuccess
          className="mt-4 grid gap-4"
          submitClassName="btn btn-ghost"
        >
          <Field label={t.pwCurrent} name="current" type="password" autoComplete="current-password" required />
          <Field
            label={t.pwNew}
            name="next"
            type="password"
            autoComplete="new-password"
            hint={t.passwordHint}
            required
            minLength={8}
          />
        </ActionForm>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        {s.raw.support_url && (
          <ExternalLink href={s.raw.support_url} className="btn btn-ghost">
            {t.support}
          </ExternalLink>
        )}
        <form action="/api/auth/logout" method="post">
          <button type="submit" className="btn btn-ghost">
            {t.logout}
          </button>
        </form>
      </div>
    </>
  );
}
