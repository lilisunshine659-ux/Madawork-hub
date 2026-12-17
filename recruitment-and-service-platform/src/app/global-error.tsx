"use client";

/** Last-resort boundary: renders its own document when the root layout fails. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="fr">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: "1rem",
          background: "#0f1e18",
          color: "#f1f4ef",
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
        }}
      >
        <div style={{ width: "100%", maxWidth: "28rem", textAlign: "center" }}>
          <div
            style={{
              margin: "0 auto 1rem",
              width: 52,
              height: 52,
              borderRadius: 12,
              border: "3px solid #f4b400",
              display: "grid",
              placeItems: "center",
              fontSize: 28,
              fontWeight: 800,
              color: "#f4b400",
            }}
          >
            !
          </div>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 800, margin: 0 }}>
            This page couldn&apos;t load
          </h1>
          <p style={{ color: "#c4cfc9", marginTop: "0.5rem", lineHeight: 1.6 }}>
            L&apos;application a rencontré une erreur. Rechargez la page ; si le problème vient de la
            connexion, revenez à l&apos;accueil puis reconnectez-vous.
          </p>
          <div style={{ marginTop: "1.25rem", display: "flex", gap: "0.5rem", justifyContent: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                minHeight: 44,
                padding: "0.6rem 1.25rem",
                borderRadius: 8,
                border: 0,
                background: "#f1f4ef",
                color: "#0f1e18",
                fontWeight: 700,
                fontSize: 15,
                cursor: "pointer",
              }}
            >
              Reload
            </button>
            {/* Hard navigation on purpose: recover from a broken root tree. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{
                minHeight: 44,
                display: "inline-flex",
                alignItems: "center",
                padding: "0.6rem 1.25rem",
                borderRadius: 8,
                border: "1px solid #51615a",
                color: "#f1f4ef",
                fontWeight: 700,
                fontSize: 15,
                textDecoration: "none",
              }}
            >
              Retour à l&apos;accueil
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
