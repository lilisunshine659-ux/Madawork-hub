import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions } from "@/db/schema";
import { currentSessionRowId, getUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { parseDevice } from "@/lib/devices";

/** Read-only list of the member's own connected devices on the Account page. */
export async function MemberDevices() {
  const user = await getUser();
  if (!user) return null;

  const rows = await db
    .select()
    .from(sessions)
    .where(eq(sessions.userId, user.id))
    .orderBy(desc(sessions.lastSeenAt))
    .limit(8);
  const currentId = await currentSessionRowId();
  if (rows.length === 0) return null;

  return (
    <section className="card mt-8 p-4 sm:p-5">
      <h2 className="text-xl font-bold">Appareils connectés</h2>
      <p className="mt-1 text-sm text-muted">
        Voici les appareils actuellement connectés à votre compte. Si vous reconnaissez un appareil
        inconnu, signalez-le à l&apos;administrateur qui peut le déconnecter à distance.
      </p>
      <ul className="mt-3 divide-y divide-line">
        {rows.map((s) => {
          const device = parseDevice(s.userAgent);
          const current = s.id === currentId;
          return (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  <span className="grid size-8 place-items-center rounded-md bg-leaf-tint text-xs font-bold text-leaf-deep">
                    {device.kind === "mobile" ? "📱" : device.kind === "tablet" ? "▣" : "🖥"}
                  </span>
                  {device.label}
                  {current && <span className="tag bg-leaf-tint text-leaf-deep">Cet appareil</span>}
                </p>
                <p className="mt-1 font-mono text-xs text-muted">
                  {s.ip ? `${s.ip} · ` : ""}
                  dernière activité {formatDateTime(s.lastSeenAt)}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
