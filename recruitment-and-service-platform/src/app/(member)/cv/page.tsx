import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { cvRequests } from "@/db/schema";
import { requestCv } from "@/app/actions/member";
import { ActionForm } from "@/components/ActionForm";
import { Field, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import type { Dict } from "@/lib/dict";
import { formatDate } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "CV Pro" };

function statusTag(status: string, t: Dict) {
  switch (status) {
    case "in_progress":
      return { label: t.stProgress, className: "bg-gold-tint text-ink" };
    case "delivered":
      return { label: t.stDelivered, className: "bg-leaf-tint text-leaf-deep" };
    case "cancelled":
      return { label: t.stCancelled, className: "bg-line text-ink" };
    default:
      return { label: t.stNew, className: "bg-ink text-white" };
  }
}

export default async function CvPage() {
  const user = await requireUser();
  const [{ t, locale }, s] = await Promise.all([getT(), getSettings()]);
  const mine = await db
    .select()
    .from(cvRequests)
    .where(eq(cvRequests.userId, user.id))
    .orderBy(desc(cvRequests.createdAt))
    .limit(20);

  return (
    <>
      <PageHeader title={t.cvTitle} intro={t.cvIntro} />

      <div className="card p-4 sm:p-5">
        <ol className="space-y-3">
          {[t.cvStep1, t.cvStep2, t.cvStep3].map((step, i) => (
            <li key={step} className="flex gap-3">
              <span className="font-mono text-sm font-bold text-leaf">0{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        {s.raw.cv_price && (
          <p className="mt-4 border-t border-line pt-4">
            <span className="text-sm font-semibold uppercase tracking-wider text-muted">{t.cvPrice}</span>
            <span className="block font-display text-2xl font-extrabold">{s.raw.cv_price}</span>
          </p>
        )}
      </div>

      {mine.length > 0 && (
        <section className="mt-8">
          <h2 className="border-b-2 border-ink pb-2 text-xl font-bold">{t.cvMine}</h2>
          <ul className="mt-3 space-y-3">
            {mine.map((r) => {
              const tag = statusTag(r.status, t);
              return (
                <li key={r.id} className="card p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`tag ${tag.className}`}>{tag.label}</span>
                    <span className="font-mono text-xs text-muted">{formatDate(r.createdAt, locale)}</span>
                  </div>
                  <p className="mt-2 font-semibold">{r.targetJob}</p>
                  {r.adminNote && (
                    <p className="notice notice-ok mt-3 whitespace-pre-line break-words">
                      <span className="block text-xs font-bold uppercase tracking-wider">{t.cvNote}</span>
                      {r.adminNote}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="card mt-8 p-4 sm:p-5">
        <h2 className="text-xl font-bold">{t.cvFormTitle}</h2>
        <ActionForm
          action={requestCv}
          submitLabel={t.cvSubmit}
          pendingLabel={t.sending}
          resetOnSuccess
          className="mt-4 grid gap-4"
        >
          <Field label={t.cvFullName} name="fullName" autoComplete="name" required maxLength={120} />
          <Field label={t.cvContact} name="contact" required maxLength={120} />
          <Field label={t.cvTarget} name="targetJob" required maxLength={160} />
          <Field label={t.cvDetails} name="details" textarea rows={7} required maxLength={5000} />
        </ActionForm>
      </section>
    </>
  );
}
