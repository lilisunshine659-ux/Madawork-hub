import { desc } from "drizzle-orm";
import { db } from "@/db";
import { earnLinks } from "@/db/schema";
import { saveLink } from "@/app/actions/admin";
import { ActionForm } from "@/components/ActionForm";
import { AddPanel, AdminTitle, DeleteForm, EmptyAdmin, Row } from "@/components/admin";
import { Check, Field } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";

type EarnLink = typeof earnLinks.$inferSelect;

function LinkFields({ link }: { link?: EarnLink }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom du site" name="name" defaultValue={link?.name} required maxLength={120} />
        <Field
          label="Catégorie"
          name="category"
          defaultValue={link?.category}
          maxLength={60}
          placeholder="ex. Micro-tâches, Sondages, Freelance"
        />
      </div>
      <Field
        label="Lien du site (Premium)"
        name="url"
        defaultValue={link?.url}
        required
        maxLength={500}
        placeholder="https://…"
      />
      <Field
        label="Description (visible par tous les membres)"
        name="description"
        textarea
        rows={3}
        defaultValue={link?.description}
        maxLength={2000}
        hint="Comment ça marche, combien on peut gagner, comment on est payé."
      />
      <Check label="Accessible aux comptes gratuits" name="isFree" defaultChecked={link?.isFree} />
    </>
  );
}

export default async function AdminLinks() {
  await requireAdmin();
  const rows = await db.select().from(earnLinks).orderBy(desc(earnLinks.createdAt));

  return (
    <>
      <AdminTitle
        title="Sites pour gagner de l'argent"
        intro="Le nom et la description sont visibles par tous ; le lien est réservé aux membres Premium, sauf si vous le rendez gratuit."
      />
      <AddPanel label="Ajouter un site" open={rows.length === 0}>
        <ActionForm action={saveLink} submitLabel="Ajouter le site" resetOnSuccess className="grid gap-4">
          <LinkFields />
        </ActionForm>
      </AddPanel>

      {rows.length === 0 ? (
        <EmptyAdmin>Aucun site enregistré.</EmptyAdmin>
      ) : (
        <ul className="space-y-2">
          {rows.map((l) => (
            <li key={l.id}>
              <Row
                summary={
                  <>
                    {l.category && <span className="tag bg-ink text-white">{l.category}</span>}
                    <span className="order-last min-w-0 basis-full truncate font-semibold sm:order-none sm:flex-1 sm:basis-0">{l.name}</span>
                    {l.isFree && <span className="tag bg-leaf-tint text-leaf-deep">Gratuit</span>}
                  </>
                }
              >
                <ActionForm action={saveLink} submitLabel="Enregistrer" className="grid gap-4">
                  <input type="hidden" name="id" value={l.id} />
                  <LinkFields link={l} />
                </ActionForm>
                <DeleteForm kind="link" id={l.id} />
              </Row>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
