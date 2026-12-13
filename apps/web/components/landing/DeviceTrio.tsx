"use client";

import { useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import { useCallback, useEffect, useRef, useState } from "react";

type Device = "console" | "tv" | "phone";
const DEVICES: Device[] = ["console", "tv", "phone"];

/** The simulated line: the phone's owner is A045; after two more calls it starts over. */
const FIRST = 41;
const YOU = 45;
const LAST = 47;
const AUTOPLAY_MS = 2800;
const IDLE_AFTER_USER_MS = 9000;

const ticket = (n: number) => `A${String(n).padStart(3, "0")}`;

/**
 * An interactive prototype of the three screens of one line: the staff console, the TV by the
 * door and the customer's phone. "Call next" (in the console or below) moves the same line on
 * all three. On wide screens the trio tilts toward the pointer, fans out to show what each
 * screen is for, and brings one device forward. On phones it shows one device at a time.
 */
export function DeviceTrio({ joinUrl }: { joinUrl: string }) {
  const t = useTranslations("home");
  const tc = useTranslations("console");
  const td = useTranslations("display");
  const tt = useTranslations("ticket");
  const names = t.raw("trioNames") as string[];

  const [serving, setServing] = useState(FIRST);
  const [split, setSplit] = useState(false);
  const [focus, setFocus] = useState<Device | null>(null);
  const [narrow, setNarrow] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const idleUntil = useRef(0);
  const visible = useRef(false);

  const callNext = useCallback(() => setServing((n) => (n >= LAST ? FIRST : n + 1)), []);
  const touched = useCallback(() => {
    idleUntil.current = performance.now() + IDLE_AFTER_USER_MS;
  }, []);

  // One device at a time on narrow screens.
  useEffect(() => {
    const mq = matchMedia("(max-width: 767px)");
    const update = () => setNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Autoplay while on screen and nobody is using it: the line moves by itself.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => (visible.current = entry.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    const timer = setInterval(() => {
      if (visible.current && !document.hidden && performance.now() > idleUntil.current) callNext();
    }, AUTOPLAY_MS);
    return () => {
      io.disconnect();
      clearInterval(timer);
    };
  }, [callNext]);

  // The trio leans toward the pointer (and follows a drag), on a spring. Fine pointers only.
  useEffect(() => {
    const el = root.current;
    const g = group.current;
    if (
      !el ||
      !g ||
      !matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches
    )
      return;
    const stage = el.querySelector<HTMLElement>(".trio-stage");
    if (!stage) return;
    let raf = 0;
    let last = 0;
    let rx = 4;
    let ry = 0;
    let vx = 0;
    let vy = 0;
    let tx = 4;
    let ty = 0;
    let drag: { x: number; from: number } | null = null;
    const frame = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      vx += (90 * (tx - rx) - 16 * vx) * dt;
      vy += (90 * (ty - ry) - 16 * vy) * dt;
      rx += vx * dt;
      ry += vy * dt;
      g.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      const settled = Math.abs(tx - rx) + Math.abs(ty - ry) + Math.abs(vx) + Math.abs(vy) < 0.02;
      raf = settled ? 0 : requestAnimationFrame(frame);
      if (settled) last = 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const move = (e: PointerEvent) => {
      const box = stage.getBoundingClientRect();
      const px = Math.max(-1, Math.min(1, ((e.clientX - box.left) / box.width - 0.5) * 2));
      const py = Math.max(-1, Math.min(1, ((e.clientY - box.top) / box.height - 0.5) * 2));
      if (drag) {
        ty = Math.max(-22, Math.min(22, drag.from + (e.clientX - drag.x) * 0.25));
      } else {
        ty = px * 7;
        tx = 4 - py * 4;
      }
      kick();
    };
    const down = (e: PointerEvent) => {
      if (e.button > 0 || (e.target as HTMLElement).closest("button")) return;
      drag = { x: e.clientX, from: ty };
      touched();
    };
    const up = () => (drag = null);
    const leave = () => {
      drag = null;
      tx = 4;
      ty = 0;
      kick();
    };
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    stage.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      stage.removeEventListener("pointerleave", leave);
      g.style.transform = "";
    };
  }, [touched]);

  const shown: Device | null = focus ?? (narrow ? "phone" : null);
  const pick = (d: Device) => {
    touched();
    setFocus((f) => (f === d && !narrow ? null : d));
  };

  const waiting = [1, 2, 3, 4].map((i) => serving + i).filter((n) => n <= LAST + 2);
  const phone = serving < YOU ? "waiting" : serving === YOU ? "called" : "served";
  const ahead = Math.max(YOU - serving - 1, 0);
  const desk = t("demoDesk");
  const place = t("trioPlace");
  const nameOf = (n: number) => names[n % names.length];
  const label: Record<Device, string> = { console: t("trioConsole"), tv: t("trioTv"), phone: t("trioPhone") };
  const spec: Record<Device, string> = {
    console: t("trioConsoleSpec"),
    tv: t("trioTvSpec"),
    phone: t("trioPhoneSpec"),
  };

  return (
    <div
      ref={root}
      role="group"
      className="trio"
      data-split={split || undefined}
      data-focus={shown ?? undefined}
      aria-label={t("trioLabel")}
    >
      <div className="trio-controls">
        <div className="trio-tabs" role="group" aria-label={t("trioFocusLabel")}>
          {DEVICES.map((d) => (
            <button key={d} type="button" aria-pressed={shown === d} className="trio-tab" onClick={() => pick(d)}>
              <DeviceIcon device={d} />
              <span>{label[d]}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn btn-primary trio-call"
            onClick={() => {
              touched();
              callNext();
            }}
          >
            {tc("callNext")}{" "}
            <span className="font-mono text-sm opacity-80">{ticket(serving >= LAST ? FIRST : serving + 1)}</span>
          </button>
          <button
            type="button"
            className="btn btn-quiet trio-split-toggle"
            aria-pressed={split}
            onClick={() => {
              touched();
              setSplit((s) => !s);
            }}
          >
            {split ? t("trioJoin") : t("trioSplit")}
            <span className="trio-plus" aria-hidden />
          </button>
        </div>
      </div>

      <div className="trio-stage">
        <div ref={group} className="trio-group">
          <span className="trio-floor" aria-hidden />

          {/* Staff console on a laptop: theme aware, the one screen you can press. */}
          <figure className="trio-dev trio-console" data-device="console">
            <div className="trio-lid">
              <div className="trio-screen console-ui">
                <div className="cu-top" aria-hidden>
                  <b>{place}</b>
                  <span className="cu-open">
                    <i />
                    {tc("statusOPEN")}
                  </span>
                </div>
                <div className="cu-card">
                  <div className="cu-row" aria-hidden>
                    <span>{tc("nowServing")}</span>
                    <span>{tc("servedToday", { count: 12 + serving - FIRST })}</span>
                  </div>
                  <p className="cu-num" aria-live="polite">
                    <span key={serving} className="trio-roll">
                      {ticket(serving)}
                    </span>
                  </p>
                  <div className="cu-chips" aria-hidden>
                    <span>{tc("served")}</span>
                    <span>{tc("recall")}</span>
                    <span>{tc("noShow")}</span>
                  </div>
                  <button
                    type="button"
                    className="cu-call"
                    onClick={() => {
                      touched();
                      callNext();
                    }}
                  >
                    {tc("callNext")} · {ticket(serving >= LAST ? FIRST : serving + 1)}
                  </button>
                </div>
                <div className="cu-list" aria-hidden>
                  <p>
                    {tc("waitingList")} · {waiting.length}
                  </p>
                  {waiting.slice(0, 3).map((n) => (
                    <div key={n} className="cu-item">
                      <b>{ticket(n)}</b>
                      <span>{nameOf(n)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <span className="trio-glare" aria-hidden />
            </div>
            <span className="trio-base" aria-hidden />
            <figcaption className="trio-spec">
              <b>{label.console}</b>
              <small>{spec.console}</small>
            </figcaption>
          </figure>

          {/* The TV by the door: always dark, readable from across the room. */}
          <figure className="trio-dev trio-tv" data-device="tv">
            <div className="trio-bezel">
              <div className="trio-screen tv-ui" aria-hidden>
                <div className="tv-main">
                  <p className="tv-label">{td("nowServing")}</p>
                  <p className="tv-num">
                    <span key={serving} className="trio-roll">
                      {ticket(serving)}
                    </span>
                  </p>
                  <p className="tv-desk">{desk}</p>
                </div>
                <div className="tv-side">
                  <p className="tv-label">{td("next")}</p>
                  {waiting.slice(0, 3).map((n) => (
                    <p key={n} className="tv-next">
                      {ticket(n)}
                    </p>
                  ))}
                  <div className="tv-join">
                    <span className="tv-qr">
                      <QRCodeSVG value={joinUrl} size={96} marginSize={0} bgColor="#ffffff" fgColor="#0e1525" />
                    </span>
                    <span>{td("join")}</span>
                  </div>
                </div>
              </div>
              <span className="trio-glare" aria-hidden />
            </div>
            <span className="trio-stand" aria-hidden />
            <figcaption className="trio-spec">
              <b>{label.tv}</b>
              <small>{spec.tv}</small>
            </figcaption>
          </figure>

          {/* The customer's phone: counts down, then floods cobalt on their turn. */}
          <figure className="trio-dev trio-phone" data-device="phone">
            <div className="trio-handset">
              <div className="trio-screen phone-ui" data-state={phone} aria-live="polite">
                <p className="pu-queue" aria-hidden>
                  {tt("queue")}: <b>{place}</b>
                </p>
                {phone === "waiting" && (
                  <div className="pu-ticket">
                    <span>{tt("yourTicket")}</span>
                    <b>{ticket(YOU)}</b>
                    <i aria-hidden />
                    <p>
                      <strong key={ahead} className="trio-roll">
                        {ahead}
                      </strong>{" "}
                      {ahead === 0 ? tt("next") : tt("aheadLabel")}
                    </p>
                    <span className="pu-dots" aria-hidden>
                      {Array.from({ length: 4 }, (_, i) => (
                        <span key={i} data-on={i < ahead || undefined} />
                      ))}
                      <span data-you />
                    </span>
                  </div>
                )}
                {phone === "waiting" && <p className="pu-note">{tt("waiting")}</p>}
                {phone === "called" && (
                  <div className="pu-called">
                    <span>{tt("calledTitle")}</span>
                    <b>{ticket(YOU)}</b>
                    <p>{tt("calledBody", { desk })}</p>
                  </div>
                )}
                {phone === "served" && (
                  <div className="pu-ticket pu-served">
                    <span>{tt("yourTicket")}</span>
                    <b>{ticket(YOU)}</b>
                    <em>{tt("stamp")}</em>
                    <p>{tt("served")}</p>
                  </div>
                )}
              </div>
            </div>
            <figcaption className="trio-spec">
              <b>{label.phone}</b>
              <small>{spec.phone}</small>
            </figcaption>
          </figure>
        </div>
      </div>
      <p className="trio-hint">{t("trioHint")}</p>
    </div>
  );
}

function DeviceIcon({ device }: { device: Device }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {device === "console" && <path d="M3 3.5h10v6.5H3zM1.5 12.5h13" />}
      {device === "tv" && <path d="M1.75 2.75h12.5v8.5H1.75zM5.5 14h5" />}
      {device === "phone" && (
        <path d="M5 1.5h6a.5.5 0 0 1 .5.5v12a.5.5 0 0 1-.5.5H5a.5.5 0 0 1-.5-.5V2a.5.5 0 0 1 .5-.5zM7.25 12.5h1.5" />
      )}
    </svg>
  );
}
