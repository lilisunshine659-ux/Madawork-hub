import Link from "next/link";
import { Icon } from "@/components/Icon";
import { getT } from "@/lib/i18n";

export default async function NotFound() {
  const { t } = await getT();
  return (
    <main className="grid min-h-[70vh] place-items-center px-4 py-16">
      <section className="text-center">
        <p className="font-mono text-6xl font-extrabold text-leaf">404</p>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight">Page introuvable</h1>
        <p className="mx-auto mt-2 max-w-sm text-muted">
          Cette page n&apos;existe pas ou a été déplacée.
        </p>
        <Link href="/" className="btn btn-primary mt-6">
          <Icon name="arrow" className="size-4 rotate-180" /> {t.back} · Accueil
        </Link>
      </section>
    </main>
  );
}
