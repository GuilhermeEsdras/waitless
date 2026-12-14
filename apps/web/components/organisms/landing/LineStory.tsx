"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { loadGsap, prefersReducedMotion } from "@/lib/gsap";

// The mark's corners, and the dot that floats above them (see components/atoms/Mark.tsx).
const CORNERS = [
  [12, 24],
  [29, 70],
  [48, 36],
  [67, 70],
  [75, 49],
] as const;
const FLOAT = [85, 20] as const;
const IN_LINE = [10, 25, 40, 55, 70, 85];
const LINE_Y = 60;

/**
 * Scroll story: six people stand in a line, the line folds into the W of the mark and the last
 * person lifts off it. Rendered in its final state, so it reads fine without motion.
 */
export function LineStory() {
  const t = useTranslations("home");
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let revert: (() => void) | undefined;
    let cancelled = false;
    loadGsap().then(({ gsap }) => {
      if (cancelled || !root.current) return;
      const ctx = gsap.context(() => {
        const dots = gsap.utils.toArray<SVGCircleElement>(".story-dot");
        const captions = gsap.utils.toArray<HTMLElement>(".story-caption");
        root.current!.dataset.animated = "true";
        gsap.set(".story-path", { strokeDashoffset: 1 });
        dots.forEach((dot, i) => gsap.set(dot, { attr: { cx: IN_LINE[i], cy: LINE_Y, r: 4.5 } }));
        gsap.set(".story-float-accent", { opacity: 0 });
        gsap.set(captions.slice(1), { autoAlpha: 0, y: 16 });

        const tl = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          scrollTrigger: { trigger: ".story-pin", start: "top top", end: "+=160%", pin: true, scrub: 0.6 },
        });
        tl.to(dots.slice(0, 5), {
          attr: { cy: LINE_Y - 4 },
          duration: 0.15,
          stagger: 0.03,
          yoyo: true,
          repeat: 1,
          ease: "sine.inOut",
        });
        CORNERS.forEach(([cx, cy], i) => tl.to(dots[i], { attr: { cx, cy, r: 5.5 }, duration: 0.5 }, 0.3 + i * 0.04));
        tl.to(captions[0], { autoAlpha: 0, y: -16, duration: 0.15 }, 0.45).to(
          captions[1],
          { autoAlpha: 1, y: 0, duration: 0.15 },
          0.55,
        );
        tl.to(".story-path", { strokeDashoffset: 0, duration: 0.45, ease: "power1.inOut" }, 0.75);
        tl.to(dots[5], { attr: { cx: FLOAT[0], cy: FLOAT[1], r: 9 }, duration: 0.4, ease: "back.out(2)" }, 1.15);
        tl.to(".story-float-accent", { opacity: 1, duration: 0.15 }, 1.45);
        tl.to(captions[1], { autoAlpha: 0, y: -16, duration: 0.15 }, 1.15).to(
          captions[2],
          { autoAlpha: 1, y: 0, duration: 0.15 },
          1.3,
        );
        tl.to({}, { duration: 0.3 });
      }, root);
      revert = () => ctx.revert();
    });
    return () => {
      cancelled = true;
      revert?.();
    };
  }, []);

  return (
    <section ref={root} id="story" className="line-story relative" aria-labelledby="story-title">
      <div className="story-pin mx-auto grid min-h-dvh w-full max-w-5xl items-center gap-10 px-5 py-20 md:grid-cols-[1fr_1fr]">
        <div>
          <p className="font-mono text-sm text-accent">{t("storyEyebrow")}</p>
          <h2
            id="story-title"
            className="mt-4 text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.04] font-semibold tracking-[-0.035em]"
          >
            {t("storyTitle")}
          </h2>
          <p className="mt-5 max-w-[46ch] text-lg leading-relaxed text-fg-muted">{t("storyBody")}</p>
          <ol className="story-captions mt-10 font-display text-[clamp(1.6rem,3vw,2.4rem)] leading-tight font-bold text-balance uppercase">
            <li className="story-caption">{t("story1")}</li>
            <li className="story-caption">{t("story2")}</li>
            <li className="story-caption text-accent">{t("story3")}</li>
          </ol>
        </div>
        <svg viewBox="0 0 96 96" className="mx-auto w-full max-w-[26rem] overflow-visible text-fg" aria-hidden>
          <path
            className="story-path"
            d="M12 24 L29 70 L48 36 L67 70 L75 49"
            pathLength={1}
            strokeDasharray={1}
            fill="none"
            stroke="currentColor"
            strokeWidth="11"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {CORNERS.map(([cx, cy], i) => (
            <circle key={i} className="story-dot" cx={cx} cy={cy} r={5.5} fill="currentColor" />
          ))}
          <g>
            <circle className="story-dot" cx={FLOAT[0]} cy={FLOAT[1]} r={9} fill="currentColor" />
          </g>
          <circle className="story-float-accent" cx={FLOAT[0]} cy={FLOAT[1]} r={9} fill="var(--accent)" />
        </svg>
      </div>
    </section>
  );
}
