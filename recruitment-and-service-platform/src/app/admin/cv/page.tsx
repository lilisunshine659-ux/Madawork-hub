import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { cvRequests, users } from "@/db/schema";
import { updateCv } from "@/app/actions/admin";
import { ActionForm } from "@/components/ActionForm";
import { AdminTitle, DeleteForm, EmptyAdmin, Row } from "@/components/admin";
import { Field, Select } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";

const statusOptions = [
  { value: "new", label: "Reçue" },
  { value: "in_progress", label: "En cours" },
  { value: "delivered", label: "Livré" },
  { value: "cancelled", label: "Annulée" },
];

const statusClass: Record<string, string> = {
  new: "bg-gold text-ink",
  in_progress: "bg-gold-tint text-ink",
  delivered: "bg-leaf-tint text-leaf-deep",
  cancelled: "bg-line text-ink",
};

export default async function AdminCv() {
  await requireAdmin();
  const rows = await db
    .select({
      id: cvRequests.id,
      fullName: cvRequests.fullName,
      contact: cvRequests.contact,
      targetJob: cvRequests.targetJob,
      details: cvRequests.details,
      status: cvRequests.status,
      adminNote: cvRequests.adminNote,
      createdAt: cvRequests.createdAt,
      userEmail: users.email,
    })
    .from(cvRequests)
    .innerJoin(users, eq(cvRequests.userId, users.id))
    .orderBy(desc(cvRequests.createdAt))
    .limit(200);

  return (
    <>
      <AdminTitle
        title="Demandes de CV"
        intro="Contactez le membre, puis mettez à jour le statut. Le message que vous écrivez ici est affiché au membre sur sa page CV Pro."
      />
      {rows.length === 0 ? (
        <EmptyAdmin>Aucune demande de CV.</EmptyAdmin>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.id}>
              <Row
                summary={
                  <>
                    <span className={`tag ${statusClass[r.status] ?? "bg-line text-ink"}`}>
                      {statusOptions.find((s) => s.value === r.status)?.label ?? r.status}
                    </span>
                    <span className="order-last min-w-0 basis-full truncate font-semibold sm:order-none sm:flex-1 sm:basis-0">
                      {r.fullName} · {r.targetJob}
                    </span>
                    <span className="font-mono text-xs text-muted">{formatDateTime(r.createdAt)}</span>
                  </>
                }
              >
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-muted">Contact</dt>
                    <dd className="select-all break-words font-semibold">{r.contact}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Compte</dt>
                    <dd className="break-words font-semibold">{r.userEmail}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-muted">Parcours</dt>
                    <dd className="whitespace-pre-line break-words">{r.details}</dd>
                  </div>
                </dl>
                <ActionForm action={updateCv} submitLabel="Enregistrer" className="grid gap-4">
                  <input type="hidden" name="id" value={r.id} />
                  <Select label="Statut" name="status" options={statusOptions} defaultValue={r.status} />
                  <Field
                    label="Message pour le membre"
                    name="adminNote"
                    textarea
                    rows={3}
                    defaultValue={r.adminNote}
                    maxLength={1000}
                    placeholder="ex. Tarif, délai, informations manquantes…"
                  />
                </ActionForm>
                <DeleteForm kind="cv" id={r.id} />
              </Row>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
