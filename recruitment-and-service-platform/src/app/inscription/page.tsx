import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { Field } from "@/components/ui";
import { getUser } from "@/lib/auth";
import type { Dict } from "@/lib/dict";
import { getT } from "@/lib/i18n";

export const metadata: Metadata = { title: "Inscription" };

const ERROR_KEYS: Record<string, keyof Dict> = {
  required: "errRequired",
  email: "errEmail",
  password: "errPassword",
  email_used: "errEmailUsed",
  too_many: "errTooMany",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string }>;
}) {
  const [{ t }, user, sp] = await Promise.all([getT(), getUser(), searchParams]);
  if (user) redirect(user.role === "admin" ? "/admin" : "/offres");
  const errorKey = sp.e ? ERROR_KEYS[sp.e] : undefined;
  const error = errorKey ? t[errorKey] : undefined;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-md px-4 py-10">
        <h1 className="text-3xl font-extrabold tracking-tight">{t.registerTitle}</h1>
        <p className="mt-2 text-muted">{t.registerText}</p>
        <form method="post" action="/api/auth/register" className="card mt-6 grid gap-4 p-5">
          {error && (
            <p role="alert" className="notice notice-error">
              {error}
            </p>
          )}
          <Field label={t.name} name="name" autoComplete="name" required minLength={2} maxLength={80} />
          <Field label={t.email} name="email" type="email" autoComplete="email" required />
          <Field
            label={t.password}
            name="password"
            type="password"
            autoComplete="new-password"
            hint={t.passwordHint}
            required
            minLength={8}
          />
          <button type="submit" className="btn btn-primary w-full">
            {t.registerSubmit}
          </button>
        </form>
        <p className="mt-5">
          {t.haveAccount}{" "}
          <Link href="/connexion" className="font-semibold text-leaf underline underline-offset-4">
            {t.navLogin}
          </Link>
        </p>
      </main>
    </>
  );
}
