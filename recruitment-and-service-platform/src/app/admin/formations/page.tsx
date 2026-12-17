import { desc } from "drizzle-orm";
import { db } from "@/db";
import { formations } from "@/db/schema";
import { saveFormation } from "@/app/actions/admin";
import { ActionForm } from "@/components/ActionForm";
import { AddPanel, AdminTitle, DeleteForm, EmptyAdmin, Row } from "@/components/admin";
import { Check, Field } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";

type Formation = typeof formations.$inferSelect;

function FormationFields({ formation }: { formation?: Formation }) {
  return (
    <>
      <Field label="Titre" name="title" defaultValue={formation?.title} required maxLength={140} />
      <Field
        label="Résumé (visible par tous les membres)"
        name="summary"
        textarea
        rows={2}
        defaultValue={formation?.summary}
        required
        maxLength={400}
      />
      <Field
        label="Contenu de la formation (Premium)"
        name="content"
        textarea
        rows={12}
        defaultValue={formation?.content}
        maxLength={30000}
        hint="Les retours à la ligne sont conservés."
      />
      <Field
        label="Lien vers une ressource : vidéo, PDF, document (facultatif)"
        name="linkUrl"
        defaultValue={formation?.linkUrl}
        maxLength={500}
        placeholder="https://…"
      />
      <Check label="Accessible aux comptes gratuits" name="isFree" defaultChecked={formation?.isFree} />
    </>
  );
}

export default async function AdminFormations() {
  await requireAdmin();
  const rows = await db.select().from(formations).orderBy(desc(formations.createdAt));

  return (
    <>
      <AdminTitle
        title="Formations"
        intro="Rédigez le contenu directement ici, ou ajoutez un lien vers une vidéo ou un document."
      />
      <AddPanel label="Publier une formation" open={rows.length === 0}>
        <ActionForm
          action={saveFormation}
          submitLabel="Publier la formation"
          resetOnSuccess
          className="grid gap-4"
        >
          <FormationFields />
        </ActionForm>
      </AddPanel>

      {rows.length === 0 ? (
        <EmptyAdmin>Aucune formation publiée.</EmptyAdmin>
      ) : (
        <ul className="space-y-2">
          {rows.map((f) => (
            <li key={f.id}>
              <Row
                summary={
                  <>
                    <span className="order-last min-w-0 basis-full truncate font-semibold sm:order-none sm:flex-1 sm:basis-0">{f.title}</span>
                    {f.isFree && <span className="tag bg-leaf-tint text-leaf-deep">Gratuit</span>}
                  </>
                }
              >
                <ActionForm action={saveFormation} submitLabel="Enregistrer" className="grid gap-4">
                  <input type="hidden" name="id" value={f.id} />
                  <FormationFields formation={f} />
                </ActionForm>
                <DeleteForm kind="formation" id={f.id} />
              </Row>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
