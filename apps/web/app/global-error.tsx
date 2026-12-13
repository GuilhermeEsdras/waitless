"use client";

import { useEffect, useState } from "react";

/**
 * Root-level fallback for catastrophic errors outside the layout boundary.
 * Self-contained with Waitless brand tokens so it renders cleanly even without globals.css or NextIntl.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [pt, setPt] = useState(false);

  useEffect(() => {
    setPt(navigator.language?.toLowerCase().startsWith("pt") ?? false);
  }, []);

  const copy = pt
    ? {
        eyebrow: "Erro inesperado",
        stamp: "Fora do ar",
        title: "Algo saiu do lugar.",
        body: "Suas filas e senhas continuam salvas. Tente recarregar a página ou volte para o início.",
        retry: "Tentar de novo",
        home: "Ir para o início",
        ref: "Código",
      }
    : {
        eyebrow: "Unexpected error",
        stamp: "Out of service",
        title: "Something went wrong on our side.",
        body: "Your queues and tickets are still safe. Try loading the page again or go back to the start.",
        retry: "Try again",
        home: "Back to Waitless",
        ref: "Reference",
      };

  return (
    <html lang={pt ? "pt-BR" : "en"}>
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          padding: "2rem 1.25rem",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          background: "#f8f9fb",
          color: "#0e1525",
        }}
      >
        <style>{`
          @media (prefers-color-scheme: dark) {
            body { background: #0e1525 !important; color: #f8f9fb !important; }
            .wl-ticket { background: #151d31 !important; color: #f8f9fb !important; box-shadow: 0 18px 40px -16px rgba(0,0,0,0.6) !important; }
            .wl-muted { color: #9aa3b5 !important; }
            .wl-perf { border-color: #232c44 !important; }
            .wl-quiet { background: #151d31 !important; color: #f8f9fb !important; border-color: #232c44 !important; }
          }
          .wl-ticket {
            --notch: 14px;
            background: #ffffff;
            color: #0e1525;
            border-radius: 18px;
            box-shadow: 0 1px 0 rgba(14,21,37,0.04), 0 12px 32px -12px rgba(14,21,37,0.18);
            mask:
              radial-gradient(circle var(--notch) at 0 62%, #0000 98%, #000) left / 51% 100% no-repeat,
              radial-gradient(circle var(--notch) at 100% 62%, #0000 98%, #000) right / 51% 100% no-repeat;
          }
        `}</style>
        <main style={{ width: "100%", maxWidth: "28rem", textAlign: "center" }}>
          <div className="wl-ticket" style={{ maxWidth: "18rem", margin: "0 auto", padding: "1.5rem 1.75rem" }}>
            <p className="wl-muted" style={{ margin: 0, fontSize: "0.875rem", fontWeight: 500, color: "#4a5468" }}>
              {copy.eyebrow}
            </p>
            <p
              style={{
                margin: "0.75rem 0 0",
                fontSize: "5.25rem",
                fontWeight: 800,
                lineHeight: 0.9,
                letterSpacing: "-0.02em",
                fontVariantNumeric: "tabular-nums",
                color: "#c8323c",
              }}
            >
              500
            </p>
            <div className="wl-perf" style={{ borderTop: "2px dashed #e6e9ef", margin: "1.5rem 0" }} />
            <span
              style={{
                display: "inline-block",
                padding: "0.2rem 0.6rem",
                border: "2px solid #c8323c",
                borderRadius: "8px",
                color: "#c8323c",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                fontSize: "0.75rem",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
              }}
            >
              {copy.stamp}
            </span>
          </div>

          <h1 style={{ margin: "2rem 0 0", fontSize: "1.75rem", fontWeight: 600, letterSpacing: "-0.03em" }}>
            {copy.title}
          </h1>
          <p
            className="wl-muted"
            style={{ margin: "0.75rem auto 0", maxWidth: "38ch", lineHeight: 1.6, color: "#4a5468" }}
          >
            {copy.body}
          </p>
          {error.digest && (
            <p
              className="wl-muted"
              style={{ marginTop: "0.75rem", fontFamily: "monospace", fontSize: "0.75rem", color: "#4a5468" }}
            >
              {copy.ref}: {error.digest}
            </p>
          )}
          <div
            style={{ marginTop: "2rem", display: "flex", flexWrap: "wrap", gap: "0.75rem", justifyContent: "center" }}
          >
            <button
              type="button"
              onClick={reset}
              style={{
                minHeight: "48px",
                padding: "0 1.25rem",
                borderRadius: "999px",
                border: 0,
                background: "#2f4ae0",
                color: "#ffffff",
                fontWeight: 600,
                fontSize: "1rem",
                cursor: "pointer",
              }}
            >
              {copy.retry}
            </button>
            {/* oxlint-disable-next-line nextjs/no-html-link-for-pages -- the app crashed, so leave with a full page load. */}
            <a
              href="/waitless"
              className="wl-quiet"
              style={{
                display: "inline-flex",
                alignItems: "center",
                minHeight: "48px",
                padding: "0 1.25rem",
                borderRadius: "999px",
                border: "1px solid #e6e9ef",
                background: "#ffffff",
                color: "#0e1525",
                fontWeight: 600,
                fontSize: "1rem",
                textDecoration: "none",
              }}
            >
              {copy.home}
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
