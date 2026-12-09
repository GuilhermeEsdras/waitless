import { getLocale, getTranslations } from "next-intl/server";

type ShotProps = { name: string; themed: boolean; alt: string; width: number; height: number };

/**
 * A real capture of the app (scripts/capture-screens.mjs), in the visitor's language. Themed
 * shots ship both versions; CSS shows the one that matches the page and lazy loading skips the
 * hidden one.
 */
async function Shot({ name, themed, alt, width, height }: ShotProps) {
  const locale = await getLocale();
  const variants = themed ? (["light", "dark"] as const) : ([undefined] as const);
  return variants.map((theme) => {
    const base = `/waitless/screens/${name}.${locale}${theme ? `.${theme}` : ""}`;
    return (
      <picture key={theme ?? "only"} className={theme ? `shot shot-${theme}` : "shot"}>
        <source srcSet={`${base}.avif`} type="image/avif" />
        <img src={`${base}.webp`} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
      </picture>
    );
  });
}

export async function Screens() {
  const t = await getTranslations("home");
  return (
    <section id="screens" className="relative mx-auto w-full max-w-6xl px-5 py-24" aria-labelledby="screens-title">
      <div className="reveal mx-auto max-w-2xl text-center">
        <p className="font-mono text-sm text-accent">{t("screensEyebrow")}</p>
        <h2 id="screens-title" className="mt-4 text-balance text-[clamp(2rem,4.5vw,3.5rem)] font-semibold leading-[1.04] tracking-[-0.035em]">
          {t("screensTitle")}
        </h2>
        <p className="mx-auto mt-5 max-w-[52ch] text-lg text-fg-muted">{t("screensBody")}</p>
      </div>

      <div className="screens-stage mt-14">
        <figure className="device device-console">
          <div className="device-body">
            <div className="window">
              <div className="window-bar" aria-hidden>
                <span />
                <span />
                <span />
              </div>
              <Shot name="console" themed alt={t("screensConsole")} width={1400} height={1018} />
            </div>
          </div>
          <figcaption>{t("screensConsole")}</figcaption>
        </figure>
        <figure className="device device-tv">
          <div className="device-body">
            <div className="tv">
              <Shot name="tv" themed={false} alt={t("screensTv")} width={1600} height={900} />
            </div>
            <div className="tv-stand" aria-hidden />
          </div>
          <figcaption>{t("screensTv")}</figcaption>
        </figure>
        <figure className="device device-phone">
          <div className="device-body">
            <div className="phone">
              <Shot name="phone" themed alt={t("screensPhone")} width={780} height={1688} />
            </div>
          </div>
          <figcaption>{t("screensPhone")}</figcaption>
        </figure>
      </div>
    </section>
  );
}
