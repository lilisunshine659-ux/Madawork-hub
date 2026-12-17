"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import {
  createSession,
  getUser,
  hashPassword,
  hit,
  limited,
  verifyPassword,
} from "@/lib/auth";
import type { FormState } from "@/lib/forms";
import { getT } from "@/lib/i18n";

const passwordOf = (fd: FormData, name: string): string => {
  const value = fd.get(name);
  return typeof value === "string" ? value : "";
};

export async function changePassword(_: FormState, fd: FormData): Promise<FormState> {
  const { t } = await getT();
  const user = await getUser();
  if (!user) return { error: t.errGeneric };

  const current = passwordOf(fd, "current");
  const next = passwordOf(fd, "next");
  if (next.length < 8 || next.length > 200) return { error: t.errPassword };

  const key = `password|${user.id}`;
  if (limited(key, 8)) return { error: t.errTooMany };

  const [row] = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);
  if (!row || !(await verifyPassword(current.slice(0, 200), row.passwordHash))) {
    hit(key);
    return { error: t.errPwCurrent };
  }

  await db.update(users).set({ passwordHash: await hashPassword(next) }).where(eq(users.id, user.id));
  // Sign out every other device, then keep this one signed in.
  await db.delete(sessions).where(eq(sessions.userId, user.id));
  await createSession(user.id);
  revalidatePath("/compte");
  return { ok: t.pwOk };
}
