import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Button } from "@/components/atoms/Button";
import { LineDots } from "@/components/atoms/LineDots";
import { Ticket } from "@/components/molecules/Ticket";

const START = 3;
const STEP_MS = 1500;

/** The product in one object: the line moves, then it is your turn. It plays once and then waits for you. */
export function LiveTicket() {
  const t = useTranslations("ds.home");
  // One step past zero is the call itself.
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const ahead = Math.max(0, START - step);
  const called = step > START;

  useEffect(() => {
    if (!playing || called) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => setStep((n) => n + 1), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [playing, called, step]);

  return (
    <div className="ds-live">
      <div className="print-in">
        <Ticket
          number="A042"
          state={called ? "called" : "waiting"}
          top={t("ticketTop")}
          ahead={ahead > 0 ? ahead : undefined}
          bottom={called ? t("ticketCalled") : ahead > 0 ? t("ticketAhead", { count: ahead }) : t("ticketNext")}
        />
      </div>
      <div className="flex min-h-12 items-center justify-between gap-4">
        <LineDots ahead={ahead} label={t("lineLabel", { count: ahead })} />
        <Button
          variant="quiet"
          size="sm"
          onClick={() => {
            setPlaying(false);
            setStep(called ? 0 : step + 1);
          }}
        >
          {called ? t("again") : t("call")}
        </Button>
      </div>
    </div>
  );
}
