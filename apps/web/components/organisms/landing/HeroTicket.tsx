"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Ticket, type TicketState } from "@/components/molecules/Ticket";

type Step = { state: TicketState; ahead?: number; hold: number };

// One whole turn, told by the ticket itself: the line moves, you're up, you're served.
const STEPS: Step[] = [
  { state: "waiting", ahead: 3, hold: 1700 },
  { state: "waiting", ahead: 2, hold: 1500 },
  { state: "waiting", ahead: 1, hold: 1500 },
  { state: "waiting", ahead: 0, hold: 1800 },
  { state: "called", hold: 2800 },
  { state: "served", hold: 2000 },
];

/** The landing's ticket: plays a turn in a loop while visible and leans toward the pointer. */
export function HeroTicket() {
  const t = useTranslations("ticket");
  const th = useTranslations("home");
  const [step, setStep] = useState(0);
  const [number, setNumber] = useState(42);
  const tiltRef = useRef<HTMLDivElement>(null);
  const visible = useRef(true);

  // The loop pauses when the ticket is off screen or the tab is hidden.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: number;
    const node = tiltRef.current!;
    const io = new IntersectionObserver(([entry]) => (visible.current = entry.isIntersecting));
    io.observe(node);
    const tick = (index: number) => {
      timer = window.setTimeout(() => {
        if (!visible.current || document.hidden) return tick(index);
        const next = (index + 1) % STEPS.length;
        if (next === 0) setNumber((n) => (n >= 99 ? 42 : n + 1));
        setStep(next);
        tick(next);
      }, STEPS[index].hold);
    };
    tick(0);
    return () => {
      window.clearTimeout(timer);
      io.disconnect();
    };
  }, []);

  // Tilt toward the pointer, eased every frame. Writes the style directly: no React renders.
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const node = tiltRef.current;
    if (!fine || calm || !node) return;
    let frame = 0;
    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    const onMove = (event: PointerEvent) => {
      target.x = (event.clientX / window.innerWidth - 0.5) * 2;
      target.y = (event.clientY / window.innerHeight - 0.5) * 2;
      if (!frame) frame = requestAnimationFrame(render);
    };
    const render = () => {
      current.x += (target.x - current.x) * 0.08;
      current.y += (target.y - current.y) * 0.08;
      node.style.transform = `perspective(1000px) rotateY(${current.x * 6}deg) rotateX(${-current.y * 5}deg) rotate(-2deg)`;
      const settled = Math.abs(target.x - current.x) < 0.001 && Math.abs(target.y - current.y) < 0.001;
      frame = settled ? 0 : requestAnimationFrame(render);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  const { state, ahead } = STEPS[step];
  const label = `A${String(number).padStart(3, "0")}`;
  const bottom =
    state === "called" ? (
      <span className="text-xl font-semibold">{t("calledBody", { desk: th("demoDesk") })}</span>
    ) : state === "served" ? (
      <span key={label} className="stamp stamp-in text-sm">
        {t("stamp")}
      </span>
    ) : ahead ? (
      <span>{t("aheadLabel")}</span>
    ) : (
      <span className="font-semibold">{t("next")}</span>
    );

  return (
    <div
      ref={tiltRef}
      className="hero-ticket mx-auto w-full max-w-sm will-change-transform"
      style={{ transform: "rotate(-2deg)" }}
    >
      <div className="print-in" style={{ "--delay": "450ms" } as React.CSSProperties}>
        <Ticket
          number={label}
          state={state}
          top={state === "called" ? t("calledTitle") : t("yourTicket")}
          ahead={state === "waiting" && ahead ? ahead : undefined}
          bottom={bottom}
          className={state === "waiting" && ahead === 0 ? "breathe" : undefined}
        />
      </div>
    </div>
  );
}
