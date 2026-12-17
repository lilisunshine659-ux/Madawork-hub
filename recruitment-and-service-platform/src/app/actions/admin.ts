"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  agencies,
  cvRequests,
  earnLinks,
  formations,
  offers,
  payments,
  reports,
  sessions,
  settings,
  users,
} from "@/db/schema";
import { getUser, hashPassword } from "@/lib/auth";
import { checked, field, intField, type FormState } from "@/lib/forms";
import { PLATFORMS, safeUrl } from "@/lib/format";
import { SETTING_KEYS } from "@/lib/settings";

// Every export below is a public endpoint: each one re-checks the admin role itself.
async function isAdmin(): Promise<boolean> {
  return (await getUser())?.role === "admin";
}

const DENIED: FormState = { error: "Accès refusé." };
const BAD_URL: FormState = {
  error: "Lien invalide : utilisez une adresse http(s), un lien t.me ou un @identifiant Telegram.",
};

function done(message: string): FormState {
  revalidatePath("/", "layout");
  return { ok: message };
}

/** Returns undefined when the link is present but invalid. */
function optionalUrl(fd: FormData, name: string): string | null | undefined {
  const raw = field(fd, name, 500);
  if (!raw) return null;
  return safeUrl(raw) ?? undefined;
}

const extendPremium = (days: number) =>
  sql`greatest(coalesce(${users.premiumUntil}, now()), now()) + make_interval(days => ${days}::int)`;

/* ---------- Content ---------- */

export async function saveOffer(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await isAdmin())) return DENIED;
  const id = intField(fd, "id");
  const title = field(fd, "title", 140);
  const summary = field(fd, "summary", 400);
  const platform = field(fd, "platform", 20);
  if (!title || !summary || !PLATFORMS.some((p) => p.id === platform)) {
    return { error: "Le titre, la plateforme et le résumé sont obligatoires." };
  }
  const contactUrl = optionalUrl(fd, "contactUrl");
  if (contactUrl === undefined) return BAD_URL;

  const values = {
    title,
    platform,
    summary,
    agencyName: field(fd, "agencyName", 120),
    pay: field(fd, "pay", 120),
    description: field(fd, "description", 6000),
    contactUrl,
    isFree: checked(fd, "isFree"),
    isOpen: checked(fd, "isOpen"),
  };
  if (id) await db.update(offers).set(values).where(eq(offers.id, id));
  else await db.insert(offers).values(values);
  return done(id ? "Offre mise à jour." : "Offre publiée.");
}

export async function saveAgency(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await isAdmin())) return DENIED;
  const id = intField(fd, "id");
  const name = field(fd, "name", 120);
  const status = field(fd, "status", 20);
  if (!name || (status !== "trusted" && status !== "scam")) {
    return { error: "Le nom et le statut sont obligatoires." };
  }
  const contactUrl = optionalUrl(fd, "contactUrl");
  if (contactUrl === undefined) return BAD_URL;

  const values = {
    name,
    status,
    platforms: field(fd, "platforms", 160),
    description: field(fd, "description", 4000),
    contactUrl,
  };
  if (id) await db.update(agencies).set(values).where(eq(agencies.id, id));
  else await db.insert(agencies).values(values);
  return done(id ? "Agence mise à jour." : "Agence ajoutée.");
}

export async function saveLink(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await isAdmin())) return DENIED;
  const id = intField(fd, "id");
  const name = field(fd, "name", 120);
  const url = safeUrl(field(fd, "url", 500));
  if (!name) return { error: "Le nom est obligatoire." };
  if (!url) return BAD_URL;

  const values = {
    name,
    url,
    category: field(fd, "category", 60),
    description: field(fd, "description", 2000),
    isFree: checked(fd, "isFree"),
  };
  if (id) await db.update(earnLinks).set(values).where(eq(earnLinks.id, id));
  else await db.insert(earnLinks).values(values);
  return done(id ? "Site mis à jour." : "Site ajouté.");
}

export async function saveFormation(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await isAdmin())) return DENIED;
  const id = intField(fd, "id");
  const title = field(fd, "title", 140);
  const summary = field(fd, "summary", 400);
  if (!title || !summary) return { error: "Le titre et le résumé sont obligatoires." };
  const linkUrl = optionalUrl(fd, "linkUrl");
  if (linkUrl === undefined) return BAD_URL;

  const values = {
    title,
    summary,
    content: field(fd, "content", 30_000),
    linkUrl,
    isFree: checked(fd, "isFree"),
  };
  if (id) await db.update(formations).set(values).where(eq(formations.id, id));
  else await db.insert(formations).values(values);
  return done(id ? "Formation mise à jour." : "Formation publiée.");
}

export async function deleteItem(fd: FormData) {
  if (!(await isAdmin())) return;
  const id = intField(fd, "id");
  switch (field(fd, "kind", 20)) {
    case "offer":
      await db.delete(offers).where(eq(offers.id, id));
      break;
    case "agency":
      await db.delete(agencies).where(eq(agencies.id, id));
      break;
    case "link":
      await db.delete(earnLinks).where(eq(earnLinks.id, id));
      break;
    case "formation":
      await db.delete(formations).where(eq(formations.id, id));
      break;
    case "report":
      await db.delete(reports).where(eq(reports.id, id));
      break;
    case "cv":
      await db.delete(cvRequests).where(eq(cvRequests.id, id));
      break;
  }
  revalidatePath("/", "layout");
}

/* ---------- Payments & members ---------- */

export async function reviewPayment(fd: FormData) {
  if (!(await isAdmin())) return;
  const id = intField(fd, "id");
  const approve = field(fd, "decision", 20) === "approve";

  await db.transaction(async (tx) => {
    // Only a still-pending payment can be reviewed, so a double click never extends twice.
    const [payment] = await tx
      .update(payments)
      .set({ status: approve ? "approved" : "rejected", reviewedAt: new Date() })
      .where(and(eq(payments.id, id), eq(payments.status, "pending")))
      .returning({ userId: payments.userId, days: payments.days });
    if (!payment || !approve) return;
    await tx
      .update(users)
      .set({ premiumUntil: extendPremium(payment.days) })
      .where(eq(users.id, payment.userId));
  });
  revalidatePath("/", "layout");
}

export async function grantDays(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await isAdmin())) return DENIED;
  const userId = intField(fd, "userId");
  const days = intField(fd, "days");
  if (days < 1 || days > 3650) return { error: "Indiquez un nombre de jours entre 1 et 3650." };
  await db.update(users).set({ premiumUntil: extendPremium(days) }).where(eq(users.id, userId));
  return done(`${days} jour(s) Premium ajouté(s).`);
}

export async function revokePremium(fd: FormData) {
  if (!(await isAdmin())) return;
  await db.update(users).set({ premiumUntil: null }).where(eq(users.id, intField(fd, "userId")));
  revalidatePath("/", "layout");
}

/** Force-sign-out one specific device/session of a member (anti-sharing). */
export async function revokeSession(fd: FormData) {
  if (!(await isAdmin())) return;
  const sessionId = field(fd, "sessionId", 128);
  if (sessionId) await db.delete(sessions).where(eq(sessions.id, sessionId));
  revalidatePath("/admin/membres");
}

export async function resetPassword(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await getUser();
  if (admin?.role !== "admin") return DENIED;
  const userId = intField(fd, "userId");
  if (userId === admin.id) {
    return { error: "Changez votre propre mot de passe depuis la page Compte." };
  }
  const temporary = randomBytes(9).toString("base64url");
  const [row] = await db
    .update(users)
    .set({ passwordHash: await hashPassword(temporary) })
    .where(eq(users.id, userId))
    .returning({ id: users.id });
  if (!row) return { error: "Membre introuvable." };
  await db.delete(sessions).where(eq(sessions.userId, userId));
  return {
    ok: `Mot de passe temporaire : ${temporary} (affiché une seule fois : transmettez-le au membre, qui pourra le changer depuis son compte).`,
  };
}

/* ---------- CV requests & reports ---------- */

const CV_STATUSES = ["new", "in_progress", "delivered", "cancelled"];

export async function updateCv(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await isAdmin())) return DENIED;
  const status = field(fd, "status", 20);
  if (!CV_STATUSES.includes(status)) return { error: "Statut invalide." };
  await db
    .update(cvRequests)
    .set({ status, adminNote: field(fd, "adminNote", 1000) })
    .where(eq(cvRequests.id, intField(fd, "id")));
  return done("Demande mise à jour.");
}

export async function markReport(fd: FormData) {
  if (!(await isAdmin())) return;
  const status = field(fd, "status", 20) === "new" ? "new" : "handled";
  await db.update(reports).set({ status }).where(eq(reports.id, intField(fd, "id")));
  revalidatePath("/", "layout");
}

/* ---------- Settings ---------- */

export async function saveSettings(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await isAdmin())) return DENIED;
  const values: Record<string, string> = {};
  for (const key of SETTING_KEYS) values[key] = field(fd, key, 300);

  for (const key of ["price_30", "price_90"] as const) {
    if (values[key] && !/^\d{1,9}$/.test(values[key])) {
      return { error: "Les tarifs doivent être des nombres entiers en ariary, sans espace." };
    }
  }
  if (values.support_url) {
    const url = safeUrl(values.support_url);
    if (!url) return BAD_URL;
    values.support_url = url;
  }

  await db.transaction(async (tx) => {
    for (const key of SETTING_KEYS) {
      await tx
        .insert(settings)
        .values({ key, value: values[key] })
        .onConflictDoUpdate({ target: settings.key, set: { value: values[key] } });
    }
  });
  return done("Réglages enregistrés.");
}
