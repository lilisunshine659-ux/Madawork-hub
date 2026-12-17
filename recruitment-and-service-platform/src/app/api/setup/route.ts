import { sql } from "drizzle-orm";
import { db } from "@/db";
import { initDatabase } from "@/db/init";

export const dynamic = "force-dynamic";

/**
 * One-click initializer / health check for a fresh Vercel + Neon deployment.
 * After setting DATABASE_URL in Vercel, visit:
 *   https://<votre-projet>.vercel.app/api/setup
 * It creates all tables if needed and reports the number of users.
 * The first account created via /inscription then becomes administrator.
 */
export async function GET() {
  try {
    await initDatabase();
    const result = await db.execute(sql`select count(*)::int as count from users`);
    const rows = result as unknown as { rows?: Array<{ count: number }> };
    return Response.json({ ok: true, ready: true, users: rows.rows?.[0]?.count ?? null });
  } catch (err) {
    return Response.json(
      {
        ok: false,
        ready: false,
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 },
    );
  }
}
