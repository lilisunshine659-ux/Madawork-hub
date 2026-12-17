import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reports, users } from "@/db/schema";
import { markReport } from "@/app/actions/admin";
import { AdminTitle, DeleteForm, EmptyAdmin, Row } from "@/components/admin";
import { ConfirmButton } from "@/components/ConfirmButton";
import { ExternalLink } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";

export default async function AdminReports() {
  await requireAdmin();
  const rows = await db
    .select({
      id: reports.id,
      subject: reports.subject,
      platform: reports.platform,
      details: reports.details,
      proofUrl: reports.proofUrl,
      status: reports.status,
      createdAt: reports.createdAt,
      userName: users.name,
      userEmail: users.email,
    })
    .from(reports)
    .innerJoin(users, eq(reports.userId, users.id))
    .orderBy(desc(reports.createdAt))
    .limit(200);

  return (
    <>
      <AdminTitle
        title="Signalements"
        intro="Les arnaques signalées par les membres. Après vérification, ajoutez l'agence dans « Agences » avec le statut Arnaque pour la publier dans les alertes."
      />
      {rows.length === 0 ? (
        <EmptyAdmin>Aucun signalement.</EmptyAdmin>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.id}>
              <Row
                summary={
                  <>
                    <span className={`tag ${r.status === "new" ? "bg-gold text-ink" : "bg-line text-ink"}`}>
                      {r.status === "new" ? "Nouveau" : "Traité"}
                    </span>
                    <span className="order-last min-w-0 basis-full truncate font-semibold sm:order-none sm:flex-1 sm:basis-0">{r.subject}</span>
                    <span className="font-mono text-xs text-muted">{formatDateTime(r.createdAt)}</span>
                  </>
                }
              >
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-muted">Signalé par</dt>
                    <dd className="break-words font-semibold">
                      {r.userName} · {r.userEmail}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Plateforme / groupe</dt>
                    <dd className="break-words font-semibold">{r.platform || "Non précisé"}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-muted">Récit</dt>
                    <dd className="whitespace-pre-line break-words">{r.details}</dd>
                  </div>
                </dl>
                <div className="flex flex-wrap gap-2">
                  {r.proofUrl && (
                    <ExternalLink href={r.proofUrl} className="btn btn-ghost btn-sm">
                      Voir la preuve
                    </ExternalLink>
                  )}
                  <form action={markReport}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value={r.status === "new" ? "handled" : "new"} />
                    <ConfirmButton className="btn btn-ghost btn-sm">
                      {r.status === "new" ? "Marquer comme traité" : "Remettre en « nouveau »"}
                    </ConfirmButton>
                  </form>
                  <Link href="/admin/agences" className="btn btn-ghost btn-sm">
                    Créer une alerte
                  </Link>
                </div>
                <DeleteForm kind="report" id={r.id} />
              </Row>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
