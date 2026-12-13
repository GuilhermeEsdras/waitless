"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";

const CODE_LENGTH = 6;

/** Types the code printed on a poster and goes straight to that queue. */
export function CodeEntry() {
  const t = useTranslations("errorsPage");
  const router = useRouter();
  const [code, setCode] = useState("");

  return (
    <form
      className="mx-auto mt-8 grid w-full max-w-xs gap-2 text-left"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/join/${code}`);
      }}
    >
      <label htmlFor="queue-code" className="text-sm font-medium">
        {t("codeLabel")}
      </label>
      <div className="flex gap-2">
        <input
          id="queue-code"
          className="field font-mono tracking-[0.2em] uppercase"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          required
          minLength={CODE_LENGTH}
          maxLength={CODE_LENGTH}
          placeholder="ABC234"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
        />
        <button className="btn btn-primary shrink-0">{t("codeGo")}</button>
      </div>
    </form>
  );
}
