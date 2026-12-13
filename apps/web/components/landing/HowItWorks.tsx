"use client";

import { useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef } from "react";
import { loadGsap, prefersReducedMotion } from "@/lib/gsap";

const STEPS = [1, 2, 3] as const;

/**
 * How it works, as three screens that arrive in order while the section is pinned: the poster,
 * the customer's phone and the TV. When the TV calls the number, the phone floods cobalt.
 * Rendered in its final state, so it reads fine without motion.
 */
export function HowItWorks() {
  const t = useTranslations("home");
  const tt = useTranslations("ticket");
  const td = useTranslations("display");
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let revert: (() => void) | undefined;
    let cancelled = false;
    loadGsap().then(({ gsap }) => {
      if (cancelled || !root.current) return;
      const mm = gsap.matchMedia(root);
      const build = (pinned: boolean) => {
        const steps = gsap.utils.toArray<HTMLElement>(".how-step");
        gsap.set(steps.slice(1), { opacity: 0.3 });
        gsap.set(".how-poster", { autoAlpha: 0, y: 40, rotate: -8 });
        gsap.set(".how-phone", { autoAlpha: 0, y: 80 });
        gsap.set(".how-phone-ticket", { clipPath: "inset(0 0 100% 0)" });
        gsap.set(".how-phone-called", { clipPath: "circle(0% at 50% 42%)" });
        gsap.set(".how-tv", { autoAlpha: 0, x: 60 });
        gsap.set(".how-tv-roll", { yPercent: 0 });
        gsap.set(".how-scan", { yPercent: -10, autoAlpha: 0 });
        gsap.set(".how-progress", { scaleY: 0 });

        const tl = gsap.timeline({
          defaults: { ease: "power3.out" },
          scrollTrigger: pinned
            ? { trigger: ".how-pin", start: "top top", end: "+=220%", pin: true, scrub: 0.7 }
            : { trigger: ".how-stage", start: "top 85%", end: "bottom 35%", scrub: 0.7 },
        });
        tl.to(".how-progress", { scaleY: 1, ease: "none", duration: 3 }, 0);
        tl.to(".how-poster", { autoAlpha: 1, y: 0, rotate: -4, duration: 0.6 }, 0);
        tl.to(".how-scan", { autoAlpha: 1, duration: 0.1 }, 0.4)
          .to(".how-scan", { yPercent: 900, duration: 0.5, ease: "none" }, 0.4)
          .to(".how-scan", { autoAlpha: 0, duration: 0.1 }, 0.85);
        tl.to(steps[0], { opacity: 0.3, duration: 0.2 }, 1).to(steps[1], { opacity: 1, duration: 0.2 }, 1);
        tl.to(".how-phone", { autoAlpha: 1, y: 0, duration: 0.6 }, 1);
        tl.to(".how-phone-ticket", { clipPath: "inset(0 0 0% 0)", duration: 0.6, ease: "power2.out" }, 1.3);
        tl.to(steps[1], { opacity: 0.3, duration: 0.2 }, 2).to(steps[2], { opacity: 1, duration: 0.2 }, 2);
        tl.to(".how-tv", { autoAlpha: 1, x: 0, duration: 0.6 }, 2);
        tl.to(".how-tv-roll", { yPercent: -50, duration: 0.4, ease: "power2.inOut" }, 2.45);
        tl.to(".how-phone-called", { clipPath: "circle(150% at 50% 42%)", duration: 0.55, ease: "power2.out" }, 2.6);
      };
      mm.add("(min-width: 768px)", () => build(true));
      mm.add("(max-width: 767px)", () => build(false));
      revert = () => mm.revert();
    });
    return () => {
      cancelled = true;
      revert?.();
    };
  }, []);

  return (
    <section ref={root} id="how-it-works" className="relative" aria-labelledby="how">
      <div className="how-pin mx-auto grid min-h-dvh w-full max-w-5xl items-center gap-12 px-5 py-20 md:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="font-mono text-sm text-accent">{t("howEyebrow")}</p>
          <h2
            id="how"
            className="mt-4 text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.04] font-semibold tracking-[-0.035em]"
          >
            {t("howTitle")}
          </h2>
          <ol className="relative mt-10 grid gap-7 pl-6">
            <span className="absolute top-1 left-0 h-[calc(100%-0.5rem)] w-px bg-hairline" aria-hidden />
            <span
              className="how-progress absolute top-1 left-0 h-[calc(100%-0.5rem)] w-px origin-top bg-accent"
              aria-hidden
            />
            {STEPS.map((step) => (
              <li key={step} className="how-step">
                <span className="font-display text-3xl font-bold text-accent">{step}</span>
                <h3 className="mt-1 text-xl font-semibold">{t(`step${step}Title`)}</h3>
                <p className="mt-1 text-fg-muted">{t(`step${step}Body`)}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="how-stage relative mx-auto aspect-[1.05] w-full max-w-[34rem]" aria-hidden>
          {/* The poster with its QR code. */}
          <div
            style={{ transform: "rotate(-4deg)" }}
            className="how-poster absolute top-[6%] left-0 w-[44%] rounded-lg bg-white p-[5%] text-ink shadow-[var(--shadow-ticket)]"
          >
            <div className="relative overflow-hidden rounded-md">
              <QRCodeSVG
                value="https://lab.esdras.tech/waitless/join/DEMO42"
                size={160}
                marginSize={0}
                className="h-auto w-full"
              />
              <span className="how-scan absolute inset-x-0 top-0 h-[10%] bg-gradient-to-b from-transparent via-cobalt/50 to-transparent" />
            </div>
            <p className="mt-3 text-center text-[0.7rem] leading-tight font-semibold">{td("join")}</p>
            <p className="mt-1 text-center font-mono text-[0.7rem] tracking-[0.2em] text-cobalt">DEMO42</p>
          </div>

          {/* The TV board. */}
          <div className="how-tv absolute top-0 right-0 w-[58%] rounded-lg bg-ink p-[3%] shadow-[var(--shadow-lift)] ring-1 ring-white/10">
            <div className="rounded-md bg-[#151d31] px-[8%] py-[7%] text-snow">
              <p className="text-[0.6rem] font-medium tracking-[0.14em] text-cobalt-lift uppercase">
                {td("nowServing")}
              </p>
              <div className="mt-1 h-[3.2rem] overflow-hidden">
                <div className="how-tv-roll ticket-number text-[3.2rem]" style={{ transform: "translateY(-50%)" }}>
                  <div className="h-[3.2rem]">A041</div>
                  <div className="h-[3.2rem]">A042</div>
                </div>
              </div>
              <p className="mt-2 text-[0.65rem] text-snow/60">{t("demoDesk")}</p>
            </div>
            <div className="mx-auto mt-[3%] h-1 w-1/4 rounded-full bg-white/15" />
          </div>

          {/* The customer's phone. */}
          <div className="how-phone absolute bottom-0 left-[34%] w-[38%] rounded-[1.6rem] bg-ink p-[2.2%] shadow-[0_30px_60px_-24px_rgb(14_21_37/0.6)] ring-1 ring-white/10">
            <div className="relative aspect-[9/17] overflow-hidden rounded-[1.25rem] bg-bg">
              <div className="mx-auto mt-[6%] h-[3%] w-[30%] rounded-full bg-ink/80" />
              <div className="how-phone-ticket absolute inset-x-[8%] top-[16%] rounded-[0.8rem] bg-surface p-[9%] text-fg shadow-[var(--shadow-ticket)]">
                <p className="text-[0.55rem] font-medium opacity-70">{tt("yourTicket")}</p>
                <p className="ticket-number mt-1 text-[2.6rem]">A042</p>
                <div className="my-[10%] border-t border-dashed border-hairline" />
                <p className="text-[0.6rem] font-semibold">{tt("next")}</p>
              </div>
              <div className="how-phone-called absolute inset-0 grid place-content-center bg-cobalt p-[10%] text-center text-white">
                <p className="text-[0.7rem] font-semibold tracking-[0.14em] uppercase opacity-80">
                  {tt("calledTitle")}
                </p>
                <p className="ticket-number mt-1 text-[3.2rem]">A042</p>
                <p className="mt-2 text-[0.65rem] font-medium">{tt("calledBody", { desk: t("demoDesk") })}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
