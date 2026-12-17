"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Catches rendering/action errors inside the root layout and all routes. */
export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("App error boundary:", error);
  }, [error]);

  return (
    <main className="grid min-h-[70vh] place-items-center px-4 py-16">
      <section className="card w-full max-w-md p-6 text-center">
        <p className="eyebrow">MadaWork Hub</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight">
          Cette page n&apos;a pas pu s&apos;afficher
        </h1>
        <p className="mt-2 text-muted">
          Une erreur est survenue. Réessayez, ou revenez à l&apos;accueil. Vos données ne sont pas
          perdues.
        </p>
        {error.digest && (
          <p className="mt-3 break-all font-mono text-xs text-muted">Référence : {error.digest}</p>
        )}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={reset} className="btn btn-primary">
            Réessayer
          </button>
          <Link href="/" className="btn btn-ghost">
            Retour à l&apos;accueil
          </Link>
        </div>
      </section>
    </main>
  );
}
