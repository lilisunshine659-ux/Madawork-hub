import { asc } from "drizzle-orm";
import { db } from "@/db";
import { agencies } from "@/db/schema";
import { saveAgency } from "@/app/actions/admin";
import { ActionForm } from "@/components/ActionForm";
import { AddPanel, AdminTitle, DeleteForm, EmptyAdmin, Row } from "@/components/admin";
import { Field, Select } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";

type Agency = typeof agencies.$inferSelect;

const statusOptions = [
  { value: "trusted", label: "Fiable (vérifiée)" },
  { value: "scam", label: "Arnaque (alerte)" },
];

function AgencyFields({ agency }: { agency?: Agency }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom de l'agence" name="name" defaultValue={agency?.name} required maxLength={120} />
        <Select label="Statut" name="status" options={statusOptions} defaultValue={agency?.status} />
      </div>
      <Field
        label="Plateformes"
        name="platforms"
        defaultValue={agency?.platforms}
        maxLength={160}
        placeholder="ex. Instagram, Threads"
      />
      <Field
        label="Description"
        name="description"
        textarea
        rows={4}
        defaultValue={agency?.description}
        maxLength={4000}
        hint="Agence fiable : réservée aux Premium. Alerte arnaque : visible par tous les membres, expliquez ce qui a été constaté."
      />
      <Field
        label="Lien de contact (Premium)"
        name="contactUrl"
        defaultValue={agency?.contactUrl}
        maxLength={500}
        placeholder="https://t.me/… ou @identifiant"
      />
    </>
  );
}

export default async function AdminAgencies() {
  await requireAdmin();
  const rows = await db.select().from(agencies).orderBy(asc(agencies.name));

  return (
    <>
      <AdminTitle
        title="Agences"
        intro="Les agences fiables portent le tampon « Vérifié ». Celles marquées « Arnaque » apparaissent dans les alertes, visibles par tous les membres."
      />
      <AddPanel label="Ajouter une agence" open={rows.length === 0}>
        <ActionForm action={saveAgency} submitLabel="Ajouter l'agence" resetOnSuccess className="grid gap-4">
          <AgencyFields />
        </ActionForm>
      </AddPanel>

      {rows.length === 0 ? (
        <EmptyAdmin>Aucune agence enregistrée.</EmptyAdmin>
      ) : (
        <ul className="space-y-2">
          {rows.map((a) => (
            <li key={a.id}>
              <Row
                summary={
                  <>
                    <span
                      className={`tag ${
                        a.status === "scam" ? "bg-alert-tint text-alert" : "bg-leaf-tint text-leaf-deep"
                      }`}
                    >
                      {a.status === "scam" ? "Arnaque" : "Fiable"}
                    </span>
                    <span className="order-last min-w-0 basis-full truncate font-semibold sm:order-none sm:flex-1 sm:basis-0">{a.name}</span>
                    <span className="text-sm text-muted">{a.platforms}</span>
                  </>
                }
              >
                <ActionForm action={saveAgency} submitLabel="Enregistrer" className="grid gap-4">
                  <input type="hidden" name="id" value={a.id} />
                  <AgencyFields agency={a} />
                </ActionForm>
                <DeleteForm kind="agency" id={a.id} />
              </Row>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
