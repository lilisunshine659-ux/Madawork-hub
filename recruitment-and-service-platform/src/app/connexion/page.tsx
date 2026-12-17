import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { Field } from "@/components/ui";
import { getUser } from "@/lib/auth";
import type { Dict } from "@/lib/dict";
import { getT } from "@/lib/i18n";

export const metadata: Metadata = { title: "Connexion" };

const ERROR_KEYS: Record<string, keyof Dict> = {
  required: "errRequired",
  email: "errEmail",
  password: "errPassword",
  email_used: "errEmailUsed",
  login: "errLogin",
  too_many: "errTooMany",
};

export default async function LoginPage({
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
        <h1 className="text-3xl font-extrabold tracking-tight">{t.loginTitle}</h1>
        <p className="mt-2 text-muted">{t.loginText}</p>

        <form method="post" action="/api/auth/login" className="card mt-6 grid gap-4 p-5">
          {error && (
            <p role="alert" className="notice notice-error">
              {error}
            </p>
          )}
          <Field label={t.email} name="email" type="email" autoComplete="email" required />
          <Field
            label={t.password}
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
          <button type="submit" className="btn btn-primary w-full">
            {t.loginSubmit}
          </button>
        </form>

        <p className="mt-5">
          {t.noAccount}{" "}
          <Link
            href="/inscription"
            className="font-semibold text-leaf underline underline-offset-4"
          >
            {t.navRegister}
          </Link>
        </p>
        <p className="mt-3 text-sm text-muted">{t.forgot}</p>
      </main>
    </>
  );
}
