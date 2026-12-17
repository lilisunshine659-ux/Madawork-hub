"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq, gt, ne } from "drizzle-orm";
import { db } from "@/db";
import { cvRequests, payments, reports } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { field, intField, type FormState } from "@/lib/forms";
import { safeUrl } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";

export async function submitPayment(_: FormState, fd: FormData): Promise<FormState> {
  const [{ t }, user, s] = await Promise.all([getT(), getUser(), getSettings()]);
  if (!user) return { error: t.errGeneric };

  const days = intField(fd, "days");
  const methodId = field(fd, "method", 20);
  const plan = s.plans.find((p) => p.days === days);
  const method = s.methods.find((m) => m.id === methodId);
  const reference = field(fd, "reference", 60);
  const senderPhone = field(fd, "senderPhone", 30);
  if (!plan || !method || reference.length < 4 || senderPhone.length < 6) {
    return { error: t.errRequired };
  }

  const [pending] = await db
    .select({ id: payments.id })
    .from(payments)
    .where(and(eq(payments.userId, user.id), eq(payments.status, "pending")))
    .limit(1);
  if (pending) return { error: t.errPendingExists };

  const [duplicate] = await db
    .select({ id: payments.id })
    .from(payments)
    .where(and(eq(payments.reference, reference), ne(payments.status, "rejected")))
    .limit(1);
  if (duplicate) return { error: t.errRefUsed };

  // The amount always comes from the server-side settings, never from the form.
  await db.insert(payments).values({
    userId: user.id,
    method: method.id,
    days: plan.days,
    amount: plan.price,
    reference,
    senderPhone,
  });
  revalidatePath("/", "layout");
  return { ok: t.payOk };
}

export async function requestCv(_: FormState, fd: FormData): Promise<FormState> {
  const [{ t }, user] = await Promise.all([getT(), getUser()]);
  if (!user) return { error: t.errGeneric };

  const fullName = field(fd, "fullName", 120);
  const contact = field(fd, "contact", 120);
  const targetJob = field(fd, "targetJob", 160);
  const details = field(fd, "details", 5000);
  if (!fullName || !contact || !targetJob || details.length < 10) return { error: t.errRequired };

  const [{ open }] = await db
    .select({ open: count() })
    .from(cvRequests)
    .where(and(eq(cvRequests.userId, user.id), eq(cvRequests.status, "new")));
  if (open >= 2) return { error: t.cvLimit };

  await db.insert(cvRequests).values({ userId: user.id, fullName, contact, targetJob, details });
  revalidatePath("/", "layout");
  return { ok: t.cvOk };
}

export async function reportScam(_: FormState, fd: FormData): Promise<FormState> {
  const [{ t }, user] = await Promise.all([getT(), getUser()]);
  if (!user) return { error: t.errGeneric };

  const subject = field(fd, "subject", 160);
  const platform = field(fd, "platform", 200);
  const details = field(fd, "details", 4000);
  const rawProof = field(fd, "proofUrl", 500);
  if (!subject || details.length < 10) return { error: t.errRequired };
  const proofUrl = rawProof ? safeUrl(rawProof) : null;
  if (rawProof && !proofUrl) return { error: t.errUrl };

  const [{ recent }] = await db
    .select({ recent: count() })
    .from(reports)
    .where(
      and(eq(reports.userId, user.id), gt(reports.createdAt, new Date(Date.now() - 86_400_000))),
    );
  if (recent >= 5) return { error: t.errTooManyReports };

  await db.insert(reports).values({ userId: user.id, subject, platform, details, proofUrl });
  revalidatePath("/", "layout");
  return { ok: t.reportOk };
}
