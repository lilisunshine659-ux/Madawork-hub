import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { agencies } from "@/db/schema";
import { reportScam } from "@/app/actions/member";
import { ActionForm } from "@/components/ActionForm";
import { Icon } from "@/components/Icon";
import { Empty, ExternalLink, Field, LockPanel, PageHeader } from "@/components/ui";
import { hasAccess, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";

export const metadata: Metadata = { title: "Agences" };

export default async function AgenciesPage() {
  const user = await requireUser();
  const { t } = await getT();
  const access = hasAccess(user);
  const rows = await db.select().from(agencies).orderBy(asc(agencies.name));
  const trusted = rows.filter((a) => a.status === "trusted");
  const scams = rows.filter((a) => a.status === "scam");

  return (
    <>
      <PageHeader title={t.agenciesTitle} intro={t.agenciesIntro} />

      <section>
        <h2 className="flex items-center gap-2 border-b-2 border-ink pb-2 text-xl font-bold">
          <Icon name="shield" className="size-5 text-leaf" /> {t.trustedTitle}
        </h2>
        {trusted.length === 0 ? (
          <div className="mt-3">
            <Empty>{t.trustedEmpty}</Empty>
          </div>
        ) : (
          <ul className="mt-3 space-y-3">
            {trusted.map((a) => (
              <li key={a.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold leading-snug">{a.name}</h3>
                    {a.platforms && <p className="text-sm text-muted">{a.platforms}</p>}
                  </div>
                  <span className="stamp shrink-0 text-leaf">
                    <Icon name="check" className="size-3.5" /> {t.verified}
                  </span>
                </div>
                {access ? (
                  <>
                    {a.description && (
                      <p className="mt-3 whitespace-pre-line break-words text-[15px] leading-relaxed">
                        {a.description}
                      </p>
                    )}
                    {a.contactUrl && (
                      <div className="mt-3">
                        <ExternalLink href={a.contactUrl} className="btn btn-primary btn-sm">
                          {t.agencyContact}
                        </ExternalLink>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="mt-3 flex items-center gap-2 text-sm text-muted">
                    <Icon name="lock" className="size-4" /> {t.lockedTitle}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
        {!access && trusted.length > 0 && (
          <div className="mt-4">
            <LockPanel title={t.lockedTitle} text={t.lockedText} cta={t.unlock} />
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="flex items-center gap-2 border-b-2 border-alert pb-2 text-xl font-bold">
          <Icon name="alert" className="size-5 text-alert" /> {t.scamTitle}
        </h2>
        <p className="mt-2 text-sm text-muted">{t.scamIntro}</p>
        {scams.length === 0 ? (
          <div className="mt-3">
            <Empty>{t.scamEmpty}</Empty>
          </div>
        ) : (
          <ul className="mt-3 space-y-3">
            {scams.map((a) => (
              <li key={a.id} className="rounded-xl border border-alert/40 bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold leading-snug">{a.name}</h3>
                    {a.platforms && <p className="text-sm text-muted">{a.platforms}</p>}
                  </div>
                  <span className="stamp shrink-0 text-alert">{t.scam}</span>
                </div>
                {a.description && (
                  <p className="mt-3 whitespace-pre-line break-words text-[15px] leading-relaxed">
                    {a.description}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card mt-10 p-4 sm:p-5">
        <h2 className="text-xl font-bold">{t.reportTitle}</h2>
        <p className="mt-1 text-[15px] text-muted">{t.reportIntro}</p>
        <ActionForm
          action={reportScam}
          submitLabel={t.reportSubmit}
          pendingLabel={t.sending}
          resetOnSuccess
          className="mt-4 grid gap-4"
        >
          <Field label={t.reportSubject} name="subject" required maxLength={160} />
          <Field label={t.reportPlatform} name="platform" maxLength={200} />
          <Field label={t.reportDetails} name="details" textarea rows={4} required maxLength={4000} />
          <Field label={t.reportProof} name="proofUrl" inputMode="url" maxLength={500} />
        </ActionForm>
      </section>
    </>
  );
}
