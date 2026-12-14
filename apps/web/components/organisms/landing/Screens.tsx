import { getTranslations } from "next-intl/server";
import { DeviceTrio } from "./DeviceTrio";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://lab.esdras.tech";

/** One line on three screens, as a prototype you can press (see DeviceTrio). */
export async function Screens() {
  const t = await getTranslations("home");
  return (
    <section id="screens" className="relative mx-auto w-full max-w-6xl px-5 py-24" aria-labelledby="screens-title">
      <div className="reveal grid gap-6 md:grid-cols-[1.1fr_0.9fr] md:items-end">
        <div>
          <p className="font-mono text-sm text-accent">{t("screensEyebrow")}</p>
          <h2
            id="screens-title"
            className="mt-4 text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-balance"
          >
            {t("screensTitle")}
          </h2>
        </div>
        <p className="max-w-[46ch] text-lg text-fg-muted">{t("screensBody")}</p>
      </div>
      <DeviceTrio joinUrl={`${SITE}/waitless/join/DEMO42`} />
    </section>
  );
}
