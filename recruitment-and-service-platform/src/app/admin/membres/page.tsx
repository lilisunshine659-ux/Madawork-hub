import { desc, ilike, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { grantDays, resetPassword, revokePremium, revokeSession } from "@/app/actions/admin";
import { ActionForm } from "@/components/ActionForm";
import { AdminTitle, EmptyAdmin, Row } from "@/components/admin";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Field } from "@/components/ui";
import { currentSessionRowId, requireAdmin } from "@/lib/auth";
import { formatDate, formatDateTime, isFuture } from "@/lib/format";
import { parseDevice } from "@/lib/devices";

type MemberRow = typeof users.$inferSelect;
type SessionRow = typeof sessions.$inferSelect;

export default async function AdminMembers({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const admin = await requireAdmin();
  const q = ((await searchParams).q ?? "").trim().slice(0, 100);
  const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;

  const rows: MemberRow[] = await db
    .select()
    .from(users)
    .where(q ? or(ilike(users.email, pattern), ilike(users.name, pattern)) : undefined)
    .orderBy(desc(users.createdAt))
    .limit(200);

  // Device/connection monitoring for every listed member, grouped in memory.
  const sessionRows: SessionRow[] =
    rows.length > 0
      ? await db
          .select()
          .from(sessions)
          .where(inArray(sessions.userId, rows.map((u) => u.id)))
          .orderBy(desc(sessions.lastSeenAt))
          .limit(800)
      : [];

  const byUser = new Map<number, SessionRow[]>();
  for (const s of sessionRows) {
    const list = byUser.get(s.userId) ?? [];
    list.push(s);
    byUser.set(s.userId, list);
  }
  const currentSessionId = await currentSessionRowId();

  return (
    <>
      <AdminTitle
        title="Membres et appareils"
        intro="Surveillez les comptes et les appareils connectés (anti-partage). Chaque session correspond à une connexion : appareil, navigateur, adresse IP et dernière activité. Vous pouvez déconnecter à distance un appareil suspect."
      />

      <form className="mb-5 flex gap-2">
        <label className="flex-1">
          <span className="sr-only">Rechercher un membre</span>
          <input
            name="q"
            defaultValue={q}
            placeholder="Rechercher par nom ou e-mail"
            className="input"
          />
        </label>
        <button type="submit" className="btn btn-ghost">
          Rechercher
        </button>
      </form>

      {rows.length === 0 ? (
        <EmptyAdmin>Aucun membre trouvé.</EmptyAdmin>
      ) : (
        <ul className="space-y-2">
          {rows.map((u) => {
            const premium = isFuture(u.premiumUntil);
            const devices = byUser.get(u.id) ?? [];
            return (
              <li key={u.id}>
                <Row
                  summary={
                    <>
                      {u.role === "admin" ? (
                        <span className="tag bg-ink text-white">Admin</span>
                      ) : premium ? (
                        <span className="tag bg-leaf-tint text-leaf-deep">Premium</span>
                      ) : (
                        <span className="tag bg-line text-ink">Gratuit</span>
                      )}
                      <span className="min-w-0 flex-1 truncate font-semibold">{u.name}</span>
                      <span className="hidden min-w-0 truncate text-sm text-muted sm:inline">
                        {u.email}
                      </span>
                      {devices.length > 0 && (
                        <span
                          className="tag bg-gold-tint text-ink"
                          title="Appareils actuellement connectés"
                        >
                          {devices.length} appareil{devices.length > 1 ? "s" : ""}
                        </span>
                      )}
                    </>
                  }
                >
                  <p className="text-sm text-muted">
                    {u.email} · Inscrit le {formatDate(u.createdAt, "fr")}
                    {premium && u.premiumUntil && (
                      <> · Premium jusqu&apos;au {formatDate(u.premiumUntil, "fr")}</>
                    )}
                  </p>

                  {/* Connected devices / sessions */}
                  <div className="rounded-lg border border-line bg-paper p-3">
                    <p className="flex items-center justify-between gap-2 text-sm font-bold">
                      <span>Appareils connectés ({devices.length})</span>
                      <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted">
                        anti-partage
                      </span>
                    </p>
                    {devices.length === 0 ? (
                      <p className="mt-2 text-sm text-muted">Aucune session active.</p>
                    ) : (
                      <ul className="mt-2 divide-y divide-line overflow-hidden rounded-md border border-line bg-card">
                        {devices.slice(0, 6).map((s) => {
                          const device = parseDevice(s.userAgent);
                          const isCurrent = s.id === currentSessionId;
                          return (
                            <li
                              key={s.id}
                              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3 py-2.5"
                            >
                              <div className="min-w-0">
                                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                                  <span aria-hidden>
                                    {device.kind === "mobile" ? "📱" : device.kind === "tablet" ? "▣" : "🖥"}
                                  </span>
                                  <span className="truncate">{device.label}</span>
                                  {isCurrent && (
                                    <span className="tag bg-leaf-tint text-leaf-deep">
                                      Cet appareil
                                    </span>
                                  )}
                                </p>
                                <p className="mt-0.5 break-all font-mono text-[11px] text-muted">
                                  {s.ip ? `${s.ip} · ` : ""}
                                  actif {formatDateTime(s.lastSeenAt)} · expire{" "}
                                  {formatDate(s.expiresAt, "fr")}
                                </p>
                              </div>
                              {!isCurrent && (
                                <form action={revokeSession}>
                                  <input type="hidden" name="sessionId" value={s.id} />
                                  <ConfirmButton
                                    confirm="Déconnecter cet appareil ? Le membre devra se reconnecter dessus."
                                    className="btn btn-danger btn-sm"
                                  >
                                    Déconnecter
                                  </ConfirmButton>
                                </form>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    {devices.length > 6 && (
                      <p className="mt-1.5 text-xs text-muted">
                        + {devices.length - 6} autre(s) session(s) plus ancienne(s).
                      </p>
                    )}
                  </div>

                  {u.role !== "admin" && (
                    <>
                      <ActionForm
                        action={grantDays}
                        submitLabel="Ajouter des jours Premium"
                        className="grid gap-3 sm:max-w-xs"
                      >
                        <input type="hidden" name="userId" value={u.id} />
                        <Field
                          label="Nombre de jours à ajouter"
                          name="days"
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={3650}
                          defaultValue={30}
                          required
                        />
                      </ActionForm>

                      {premium && (
                        <form action={revokePremium}>
                          <input type="hidden" name="userId" value={u.id} />
                          <ConfirmButton
                            confirm="Retirer l'accès Premium de ce membre ?"
                            className="btn btn-danger btn-sm"
                          >
                            Retirer le Premium
                          </ConfirmButton>
                        </form>
                      )}
                    </>
                  )}

                  {u.id !== admin.id && (
                    <ActionForm
                      action={resetPassword}
                      submitLabel="Réinitialiser le mot de passe"
                      submitClassName="btn btn-ghost btn-sm"
                      className="grid gap-3 border-t border-line pt-4"
                    >
                      <input type="hidden" name="userId" value={u.id} />
                    </ActionForm>
                  )}
                </Row>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
