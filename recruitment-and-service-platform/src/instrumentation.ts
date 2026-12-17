/**
 * Next.js startup hook. On the Node.js runtime (Vercel/Node server) ensure the
 * PostgreSQL schema exists, so a fresh Neon database initializes itself on
 * first boot. Failures are logged but never prevent the server from starting.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      const { initDatabase } = await import("./db/init");
      await initDatabase();
      console.log("[MadaWork Hub] Base PostgreSQL prete (tables verifiees).");
    } catch (err) {
      console.error(
        "[MadaWork Hub] Initialisation DB ignoree :",
        err instanceof Error ? err.message : err,
      );
    }
  }
}
