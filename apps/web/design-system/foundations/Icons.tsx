import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import * as icons from "@/components/atoms/icons";
import { Input } from "@/components/atoms/Input";
import { Sheet } from "./Sheet";

const ALL = Object.entries(icons).sort(([a], [b]) => a.localeCompare(b));

export function Icons() {
  const t = useTranslations("ds.icons");
  const [search, setSearch] = useState("");
  const shown = ALL.filter(([name]) => name.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <Sheet title={t("title")} lead={t("lead")}>
      <Input
        type="search"
        className="mt-10 max-w-sm"
        aria-label={t("search")}
        placeholder={t("search")}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {shown.length === 0 && <p className="mt-8 text-fg-muted">{t("none")}</p>}
      <ul className="ds-icons">
        {shown.map(([name, Icon]) => (
          <li key={name}>
            <button
              type="button"
              title={t("copy", { name })}
              onClick={async () => {
                await navigator.clipboard.writeText(`import { ${name} } from "@/components/atoms/icons";`);
                toast.success(t("copied", { name }));
              }}
            >
              <Icon size={32} />
              <span>{name.replace(/Icon$/, "")}</span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
