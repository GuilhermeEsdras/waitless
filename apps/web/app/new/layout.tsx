import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("newMeta");
  const locale = await getLocale();
  return pageMetadata({ title: t("title"), description: t("description"), path: "/new", locale });
}

export default function NewQueueLayout({ children }: { children: React.ReactNode }) {
  return children;
}
