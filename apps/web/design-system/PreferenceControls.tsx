import { useLocale, useTranslations } from "next-intl";
import { updatePreferences } from "@/.storybook/live-globals";
import { setThemePref, useTheme } from "@/lib/theme";

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; lang?: string }[];
  onChange: (value: T, origin: { x: number; y: number }) => void;
}) {
  return (
    <div className="ds-segmented" role="group" aria-label={label} data-second={value === options[1].value}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          lang={option.lang}
          aria-pressed={option.value === value}
          onClick={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            onChange(option.value, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
          }}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Theme and language for the whole design system, the frame around this page included. */
export function PreferenceControls() {
  const t = useTranslations("ds.home");
  const locale = useLocale();
  const { theme = "light" } = useTheme();
  return (
    <div className="flex flex-wrap gap-3">
      <Segmented
        label={t("theme")}
        value={theme}
        options={[
          { value: "light", label: t("light") },
          { value: "dark", label: t("dark") },
        ]}
        onChange={(next, origin) => setThemePref(next, origin)}
      />
      <Segmented
        label={t("language")}
        value={locale}
        options={[
          { value: "en", label: "English", lang: "en" },
          { value: "pt-BR", label: "Português", lang: "pt-BR" },
        ]}
        onChange={(next) => updatePreferences({ locale: next === "pt-BR" ? "pt-BR" : "en" })}
      />
    </div>
  );
}
