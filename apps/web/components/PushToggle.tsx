"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Spinner } from "@/components/Spinner";
import { api, type PushConfig } from "@/lib/api";

let cachedConfig: Promise<PushConfig> | undefined;
const getPushConfig = () => (cachedConfig ??= api.pushConfig().catch(() => ({ enabled: false, publicKey: null })));

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const out = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i++) {
    out[i] = raw.charCodeAt(i);
  }
  return out;
}

function arrayBufferToBase64Url(buffer: ArrayBuffer | null): string {
  if (!buffer) return "";
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function isIosNonStandalone(): boolean {
  if (typeof navigator === "undefined" || typeof window === "undefined") return false;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as { standalone?: boolean }).standalone === true;
  return ios && !standalone;
}

/**
 * Calm Web Push opt-in on the customer's ticket page. Stays hidden when push is unconfigured on
 * the API or unsupported, and guides iPhone Safari users toward Add to Home Screen.
 */
export function PushToggle({ token }: { token: string }) {
  const t = useTranslations("push");
  const locale = useLocale();
  const [config, setConfig] = useState<PushConfig>();
  const [supported, setSupported] = useState(false);
  const [iosHint, setIosHint] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    const hasPush =
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window;
    setSupported(hasPush);
    setIosHint(!hasPush && isIosNonStandalone());
    if (hasPush && Notification.permission === "denied") {
      setDenied(true);
    }
    getPushConfig().then((cfg) => {
      if (!active) return;
      setConfig(cfg);
      if (hasPush && cfg.enabled) {
        navigator.serviceWorker.ready
          .then((reg) => reg.pushManager.getSubscription())
          .then((sub) => {
            if (active && sub) setSubscribed(true);
          })
          .catch(() => undefined);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  if (!config?.enabled || !config.publicKey) {
    return null;
  }

  if (iosHint) {
    return (
      <p className="mt-4 rounded-md bg-surface p-3.5 text-sm text-fg-muted shadow-[inset_0_0_0_1px_var(--hairline)]">
        {t("iosHint")}
      </p>
    );
  }

  if (!supported) {
    return null;
  }

  async function enable() {
    if (!config?.publicKey) return;
    setBusy(true);
    setError(false);
    try {
      const permission = await Notification.requestPermission();
      if (permission === "denied") {
        setDenied(true);
        return;
      }
      if (permission !== "granted") {
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      const sub =
        existing ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(config.publicKey),
        }));
      const p256dh = arrayBufferToBase64Url(sub.getKey("p256dh"));
      const auth = arrayBufferToBase64Url(sub.getKey("auth"));
      await api.subscribePush(token, {
        endpoint: sub.endpoint,
        p256dh,
        auth,
        locale,
      });
      setSubscribed(true);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setError(false);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await api.unsubscribePush(token, sub.endpoint).catch(() => undefined);
        await sub.unsubscribe().catch(() => undefined);
      }
      setSubscribed(false);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-5 rounded-lg bg-surface p-4 shadow-[inset_0_0_0_1px_var(--hairline)]">
      <h2 className="text-sm font-semibold">{t("title")}</h2>
      {denied ? (
        <p className="mt-1 text-sm text-fg-muted">{t("blocked")}</p>
      ) : subscribed ? (
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-fg-muted">{t("enabled")}</p>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-fg-muted underline underline-offset-4 hover:text-fg"
            disabled={busy}
            aria-busy={busy}
            onClick={disable}
          >
            {busy && <Spinner className="size-3.5" />}
            {t("disable")}
          </button>
        </div>
      ) : (
        <>
          <p className="mt-1 text-sm text-fg-muted">{t("lead")}</p>
          {error && (
            <p role="alert" className="mt-2 text-sm text-danger">
              {t("error")}
            </p>
          )}
          <button
            type="button"
            className="btn btn-quiet mt-3 min-h-11 w-full"
            disabled={busy}
            aria-busy={busy}
            onClick={enable}
          >
            {busy && <Spinner />}
            {busy ? t("enabling") : t("enable")}
          </button>
        </>
      )}
    </section>
  );
}
