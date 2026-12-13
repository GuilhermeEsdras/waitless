"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { ErrorNote } from "@/components/ErrorNote";
import { Header } from "@/components/Header";
import { Spinner } from "@/components/Spinner";
import { Ticket } from "@/components/Ticket";
import { api, auth, type CreatedQueue } from "@/lib/api";
import { appUrl, staffKeys } from "@/lib/storage";

export default function NewQueuePage() {
  const t = useTranslations("create");
  const tt = useTranslations("ticket");
  const [name, setName] = useState("");
  const [prefix, setPrefix] = useState("A");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [created, setCreated] = useState<CreatedQueue>();
  const [copied, setCopied] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    auth.session().then(
      (s) => setSignedIn(Boolean(s.account)),
      () => undefined,
    );
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const queue = await api.createQueue(name, prefix);
      staffKeys.set(queue.code, queue.staffKey);
      setCreated(queue);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    const joinUrl = appUrl(`/join/${created.code}`);
    const consolePath = `/console/${created.code}#key=${created.staffKey}`;
    return (
      <>
        <Header />
        <main className="mx-auto w-full max-w-3xl px-5 pb-20">
          <h1 className="no-print mt-6 text-4xl font-semibold tracking-[-0.03em]">{t("doneTitle")}</h1>

          <section className="print-in mt-8 rounded-lg bg-surface p-8 text-center shadow-[inset_0_0_0_1px_var(--hairline)] print:shadow-none">
            <h2 className="text-3xl font-semibold tracking-[-0.025em]">{created.name}</h2>
            <div className="pop-in mx-auto mt-6 w-fit rounded-md bg-white p-4" style={{ animationDelay: "380ms" }}>
              <QRCodeSVG value={joinUrl} size={240} marginSize={0} />
            </div>
            <p className="mt-6 font-mono text-2xl tracking-widest">{created.code}</p>
            <p className="mt-2 text-sm text-fg-muted">{joinUrl.replace(/^https?:\/\//, "")}</p>
          </section>
          <p className="no-print mt-3 text-sm text-fg-muted">{t("posterBody")}</p>
          <Link href={`/poster/${created.code}`} className="no-print btn btn-quiet mt-3">
            {t("print")}
          </Link>

          <section className="no-print stagger mt-10" style={{ "--delay": "500ms" } as React.CSSProperties}>
            <h2 className="text-xl font-semibold">{t("staffTitle")}</h2>
            <p className="mt-2 text-fg-muted">{t("staffBody")}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href={consolePath} className="btn btn-primary">
                {t("openConsole")}
              </Link>
              <button
                type="button"
                className="btn btn-quiet"
                onClick={async () => {
                  await navigator.clipboard.writeText(appUrl(consolePath));
                  setCopied(true);
                }}
              >
                {copied ? t("copied") : t("copy")}
              </button>
            </div>
          </section>

          <section className="no-print mt-10">
            <h2 className="text-xl font-semibold">{t("displayTitle")}</h2>
            <p className="mt-2 text-fg-muted">{t("displayBody")}</p>
            <Link href={`/display/${created.code}`} className="btn btn-quiet mt-4">
              {t("openDisplay")}
            </Link>
          </section>

          <p className="no-print mt-10 border-t border-hairline pt-6 text-sm text-fg-muted">
            <Link href="/app" className="underline underline-offset-4 hover:text-fg">
              {t("keepIt")}
            </Link>
          </p>
        </main>
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="stagger relative isolate mx-auto w-full max-w-5xl px-5 pb-20">
        <div className="page-glow" aria-hidden />
        <div className="grid items-center gap-x-16 gap-y-12 pt-6 lg:min-h-[36rem] lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
          <div>
            <h1
              className="text-[clamp(2.25rem,8vw,3.25rem)] leading-[1.02] font-semibold tracking-[-0.035em]"
              style={{ "--i": 0 } as React.CSSProperties}
            >
              {t("title")}
            </h1>
            <p className="mt-3 text-fg-muted" style={{ "--i": 1 } as React.CSSProperties}>
              {t("lead")}
            </p>
            {signedIn && (
              <p className="mt-5 rounded-md bg-surface p-4 text-sm shadow-[inset_0_0_0_1px_var(--hairline)]">
                {t("signedIn")}{" "}
                <Link href="/app" className="font-semibold text-accent underline underline-offset-4">
                  {t("goToPlaces")}
                </Link>
              </p>
            )}
            <form onSubmit={submit} className="mt-8 grid gap-5" style={{ "--i": 2 } as React.CSSProperties}>
              <label className="grid gap-2">
                <span className="font-medium">{t("name")}</span>
                <input
                  className="field"
                  required
                  maxLength={60}
                  value={name}
                  placeholder={t("namePlaceholder")}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label className="grid gap-2">
                <span className="font-medium">{t("prefix")}</span>
                <input
                  className="field w-24 text-center font-display text-2xl uppercase"
                  required
                  maxLength={1}
                  pattern="[A-Za-z]"
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value.toUpperCase())}
                />
                <span className="text-sm text-fg-muted">{t("prefixHint", { example: `${prefix || "A"}001` })}</span>
              </label>
              <ErrorNote error={error} />
              <button className="btn btn-primary" disabled={busy} aria-busy={busy}>
                {busy && <Spinner />}
                {busy ? t("submitting") : t("submit")}
              </button>
            </form>
          </div>
          {/* The ticket people will get, changing as you type. The form already says it in words. */}
          <div className="mx-auto w-full max-w-[21rem] lg:-rotate-2" aria-hidden>
            <p className="mb-3 text-center text-sm text-fg-muted">{t("previewLabel")}</p>
            <Ticket
              number={`${prefix || "A"}001`}
              state="waiting"
              top={<span className="block truncate">{name.trim() || t("namePlaceholder")}</span>}
              bottom={tt("next")}
            />
          </div>
        </div>
      </main>
    </>
  );
}
