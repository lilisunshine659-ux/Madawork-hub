import { pool } from "./index";
import { SCHEMA_SQL } from "./schema-ddl";

let initPromise: Promise<void> | null = null;

/**
 * Idempotent database initializer: runs `CREATE TABLE IF NOT EXISTS` for the
 * full schema. Safe to call on every boot / cold start and against an already
 * initialized database (local preview or hosted Postgres/Neon).
 */
export function initDatabase(): Promise<void> {
  if (!initPromise) {
    initPromise = pool
      .query(SCHEMA_SQL)
      .then(() => undefined)
      .catch((err: unknown) => {
        // Allow a later request/boot to retry instead of caching the failure.
        initPromise = null;
        throw err;
      });
  }
  return initPromise;
}
