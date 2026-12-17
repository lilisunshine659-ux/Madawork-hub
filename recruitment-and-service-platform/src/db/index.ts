import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

// Local sandbox Postgres has no TLS; hosted providers (Neon, Supabase, ...)
// require SSL. sslmode=disable in the URL always wins.
const isLocal = /@(?:127\.0\.0\.1|localhost)(?::\d+)?\//.test(databaseUrl);
const sslDisabled = /[?&]sslmode=disable/.test(databaseUrl);
const ssl = isLocal || sslDisabled ? false : { rejectUnauthorized: false };

const globalForDb = globalThis as typeof globalThis & {
  __madaWorkHubPool?: Pool;
};

export const pool =
  globalForDb.__madaWorkHubPool ??
  new Pool({
    connectionString: databaseUrl,
    ssl,
    max: 10,
    idleTimeoutMillis: 30_000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__madaWorkHubPool = pool;
}

export const db = drizzle(pool);
