import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments, users } from "@/db/schema";
import { reviewPayment } from "@/app/actions/admin";
import { AdminTitle, EmptyAdmin } from "@/components/admin";
import { ConfirmButton } from "@/components/ConfirmButton";
import { requireAdmin } from "@/lib/auth";
import { ariary, formatDateTime } from "@/lib/format";
import { PAYMENT_METHODS } from "@/lib/settings";

export default async function AdminPayments() {
  await requireAdmin();
  const rows = await db
    .select({
      id: payments.id,
      method: payments.method,
      days: payments.days,
      amount: payments.amount,
      reference: payments.reference,
      senderPhone: payments.senderPhone,
      status: payments.status,
      createdAt: payments.createdAt,
      userName: users.name,
      userEmail: users.email,
    })
    .from(payments)
    .innerJoin(users, eq(payments.userId, users.id))
    .orderBy(desc(payments.createdAt))
    .limit(200);

  const pending = rows.filter((r) => r.status === "pending");
  const history = rows.filter((r) => r.status !== "pending");
  const methodLabel = (id: string) => PAYMENT_METHODS.find((m) => m.id === id)?.label ?? id;

  return (
    <>
      <AdminTitle
        title="Paiements"
        intro="Avant de valider, vérifiez dans votre téléphone que vous avez bien reçu le montant avec cette référence. La validation active le Premium du membre immédiatement."
      />

      <h2 className="border-b-2 border-ink pb-2 text-lg font-bold">À vérifier ({pending.length})</h2>
      {pending.length === 0 ? (
        <div className="mt-3">
          <EmptyAdmin>Aucun paiement en attente.</EmptyAdmin>
        </div>
      ) : (
        <ul className="mt-3 space-y-3">
          {pending.map((p) => (
            <li key={p.id} className="card p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-2xl font-extrabold">{ariary(p.amount)}</p>
                <p className="font-mono text-xs text-muted">{formatDateTime(p.createdAt)}</p>
              </div>
              <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted">Membre</dt>
                  <dd className="break-words font-semibold">
                    {p.userName} · {p.userEmail}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Durée</dt>
                  <dd className="font-semibold">{p.days} jours</dd>
                </div>
                <div>
                  <dt className="text-muted">Moyen · numéro expéditeur</dt>
                  <dd className="font-semibold">
                    {methodLabel(p.method)} · <span className="font-mono">{p.senderPhone}</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Référence</dt>
                  <dd className="select-all break-all font-mono font-bold">{p.reference}</dd>
                </div>
              </dl>
              <form action={reviewPayment} className="mt-4 flex flex-wrap gap-2">
                <input type="hidden" name="id" value={p.id} />
                <ConfirmButton
                  name="decision"
                  value="approve"
                  confirm={`Valider ce paiement et activer ${p.days} jours de Premium ?`}
                  className="btn btn-primary"
                >
                  Valider et activer
                </ConfirmButton>
                <ConfirmButton
                  name="decision"
                  value="reject"
                  confirm="Refuser ce paiement ?"
                  className="btn btn-danger"
                >
                  Refuser
                </ConfirmButton>
              </form>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-8 border-b-2 border-ink pb-2 text-lg font-bold">Historique</h2>
      {history.length === 0 ? (
        <p className="mt-3 text-muted">Aucun paiement traité.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-card">
          {history.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div className="min-w-0">
                <p className="break-words font-semibold">
                  {ariary(p.amount)} · {p.days} j · {p.userName}
                </p>
                <p className="break-all font-mono text-xs text-muted">
                  {formatDateTime(p.createdAt)} · {methodLabel(p.method)} · {p.reference}
                </p>
              </div>
              <span
                className={`tag ${
                  p.status === "approved" ? "bg-leaf-tint text-leaf-deep" : "bg-alert-tint text-alert"
                }`}
              >
                {p.status === "approved" ? "Validé" : "Refusé"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
