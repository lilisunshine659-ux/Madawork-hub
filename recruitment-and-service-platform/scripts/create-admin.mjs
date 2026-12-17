#!/usr/bin/env node
/**
 * Creates or resets the production administrator with a strong password.
 * The password is never hardcoded: it is generated (or taken from ADMIN_PASSWORD).
 *
 * Usage:
 *   node scripts/create-admin.mjs
 *   ADMIN_EMAIL=owner@example.mg ADMIN_PASSWORD='a-very-strong-password' node scripts/create-admin.mjs
 */
import { randomBytes, scryptSync } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import pg from "pg";

function loadEnv() {
  try {
    const text = readFileSync(new URL("../.env", import.meta.url), "utf8");
    for (const line of text.split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    // .env is optional when DATABASE_URL is provided by the environment.
  }
}

loadEnv();
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL est requis (dans .env ou l'environnement).");
  process.exit(1);
}

const email = (process.env.ADMIN_EMAIL || "admin@madaworkhub.mg").trim().toLowerCase();
const generated = !process.env.ADMIN_PASSWORD;

// 21 chars, guaranteed to contain upper-case, lower-case and digits.
function generatePassword() {
  const groups = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnopqrstuvwxyz", "23456789"];
  return groups.map((alphabet) => Array.from(randomBytes(7), (b) => alphabet[b % alphabet.length]).join("")).join("");
}
const password = process.env.ADMIN_PASSWORD || generatePassword();

const salt = randomBytes(16);
const key = scryptSync(password, salt, 64);
const passwordHash = `s1$${salt.toString("hex")}$${key.toString("hex")}`;

const client = new pg.Client({ connectionString });
await client.connect();
await client.query(
  `INSERT INTO users (name, email, password_hash, role, created_at)
   VALUES ($1, $2, $3, 'admin', now())
   ON CONFLICT (email)
   DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash, role = 'admin'`,
  ["Administrateur MadaWork Hub", email, passwordHash],
);
await client.end();

try {
  writeFileSync("/tmp/admin-creds.txt", `ADMIN_EMAIL=${email}\nADMIN_PASSWORD=${password}\n`, {
    mode: 0o600,
  });
} catch {
  // /tmp may not be writable on every host; stdout remains the source of truth.
}

console.log("Administrateur prêt :");
console.log(JSON.stringify({ email, password, passwordGenerated: generated }, null, 2));
