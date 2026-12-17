import { saveSettings } from "@/app/actions/admin";
import { ActionForm } from "@/components/ActionForm";
import { AdminTitle } from "@/components/admin";
import { Field } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export default async function AdminSettings() {
  await requireAdmin();
  const { raw } = await getSettings();

  return (
    <>
      <AdminTitle
        title="Réglages"
        intro="Les paiements s'ouvrent aux membres dès qu'un tarif et au moins un numéro Mobile Money sont renseignés."
      />
      <ActionForm action={saveSettings} submitLabel="Enregistrer les réglages" className="grid max-w-2xl gap-8">
        <fieldset className="card grid gap-4 p-4 sm:p-5">
          <legend className="px-1 font-display text-lg font-bold">Tarifs de l&apos;abonnement</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Prix pour 30 jours (Ar)"
              name="price_30"
              inputMode="numeric"
              pattern="[0-9]*"
              defaultValue={raw.price_30}
              placeholder="ex. 10000"
              hint="Chiffres uniquement, sans espace."
            />
            <Field
              label="Prix pour 90 jours (Ar)"
              name="price_90"
              inputMode="numeric"
              pattern="[0-9]*"
              defaultValue={raw.price_90}
              hint="Facultatif. Laissez vide pour ne proposer que 30 jours."
            />
          </div>
        </fieldset>

        <fieldset className="card grid gap-4 p-4 sm:p-5">
          <legend className="px-1 font-display text-lg font-bold">Numéros Mobile Money</legend>
          <p className="text-sm text-muted">
            Seuls les moyens de paiement dont le numéro est renseigné sont proposés aux membres.
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="MVola" name="mvola" inputMode="tel" defaultValue={raw.mvola} placeholder="034…" />
            <Field label="Orange Money" name="orange" inputMode="tel" defaultValue={raw.orange} placeholder="032…" />
            <Field label="Airtel Money" name="airtel" inputMode="tel" defaultValue={raw.airtel} placeholder="033…" />
          </div>
          <Field
            label="Nom du titulaire des comptes"
            name="payee_name"
            defaultValue={raw.payee_name}
            hint="Affiché aux membres pour qu'ils vérifient le destinataire avant d'envoyer."
          />
        </fieldset>

        <fieldset className="card grid gap-4 p-4 sm:p-5">
          <legend className="px-1 font-display text-lg font-bold">CV Pro et support</legend>
          <Field
            label="Tarif du CV Pro"
            name="cv_price"
            defaultValue={raw.cv_price}
            placeholder="ex. 15 000 Ar"
            hint="Texte libre affiché sur la page CV Pro. Laissez vide pour ne pas afficher de tarif."
          />
          <Field
            label="Lien de contact du support"
            name="support_url"
            defaultValue={raw.support_url}
            placeholder="https://t.me/… ou @identifiant"
            hint="Telegram ou WhatsApp. Affiché sur la page d'accueil et la page Compte."
          />
        </fieldset>
      </ActionForm>
    </>
  );
}
