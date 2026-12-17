import { desc } from "drizzle-orm";
import { db } from "@/db";
import { offers } from "@/db/schema";
import { saveOffer } from "@/app/actions/admin";
import { ActionForm } from "@/components/ActionForm";
import { AddPanel, AdminTitle, DeleteForm, EmptyAdmin, Row } from "@/components/admin";
import { Check, Field, Select } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { PLATFORMS, formatDateTime } from "@/lib/format";

type Offer = typeof offers.$inferSelect;

const platformOptions = PLATFORMS.map((p) => ({ value: p.id, label: p.label }));

function OfferFields({ offer }: { offer?: Offer }) {
  return (
    <>
      <Field label="Titre de l'offre" name="title" defaultValue={offer?.title} required maxLength={140} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Select label="Plateforme" name="platform" options={platformOptions} defaultValue={offer?.platform} />
        <Field label="Agence / recruteur" name="agencyName" defaultValue={offer?.agencyName} maxLength={120} />
        <Field
          label="Rémunération"
          name="pay"
          defaultValue={offer?.pay}
          maxLength={120}
          placeholder="ex. 400 000 Ar / mois"
        />
      </div>
      <Field
        label="Résumé (visible par tous les membres)"
        name="summary"
        textarea
        rows={2}
        defaultValue={offer?.summary}
        required
        maxLength={400}
        hint="Donnez envie sans révéler le contact."
      />
      <Field
        label="Détails complets (Premium)"
        name="description"
        textarea
        rows={6}
        defaultValue={offer?.description}
        maxLength={6000}
        hint="Horaires, conditions, étapes pour postuler…"
      />
      <Field
        label="Lien de contact (Premium)"
        name="contactUrl"
        defaultValue={offer?.contactUrl}
        maxLength={500}
        placeholder="https://t.me/… ou @identifiant"
      />
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <Check label="Offre ouverte" name="isOpen" defaultChecked={offer ? offer.isOpen : true} />
        <Check label="Accessible aux comptes gratuits" name="isFree" defaultChecked={offer?.isFree} />
      </div>
    </>
  );
}

export default async function AdminOffers() {
  await requireAdmin();
  const rows = await db.select().from(offers).orderBy(desc(offers.publishedAt)).limit(300);

  return (
    <>
      <AdminTitle
        title="Offres"
        intro="Chaque offre publiée apparaît dans le bulletin du jour. Le résumé est visible par tous ; les détails et le contact sont réservés aux membres Premium, sauf si vous cochez « accessible aux comptes gratuits »."
      />
      <AddPanel label="Publier une offre" open={rows.length === 0}>
        <ActionForm action={saveOffer} submitLabel="Publier l'offre" resetOnSuccess className="grid gap-4">
          <OfferFields />
        </ActionForm>
      </AddPanel>

      {rows.length === 0 ? (
        <EmptyAdmin>Aucune offre publiée.</EmptyAdmin>
      ) : (
        <ul className="space-y-2">
          {rows.map((o) => (
            <li key={o.id}>
              <Row
                summary={
                  <>
                    <span className="tag bg-ink text-white">
                      {PLATFORMS.find((p) => p.id === o.platform)?.label ?? o.platform}
                    </span>
                    <span className="order-last min-w-0 basis-full truncate font-semibold sm:order-none sm:flex-1 sm:basis-0">{o.title}</span>
                    {o.isFree && <span className="tag bg-leaf-tint text-leaf-deep">Gratuit</span>}
                    {!o.isOpen && <span className="tag bg-line text-ink">Clôturée</span>}
                    <span className="font-mono text-xs text-muted">{formatDateTime(o.publishedAt)}</span>
                  </>
                }
              >
                <ActionForm action={saveOffer} submitLabel="Enregistrer" className="grid gap-4">
                  <input type="hidden" name="id" value={o.id} />
                  <OfferFields offer={o} />
                </ActionForm>
                <DeleteForm kind="offer" id={o.id} />
              </Row>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
