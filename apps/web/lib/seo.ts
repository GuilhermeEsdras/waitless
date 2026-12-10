import type { Metadata } from "next";

export const SITE_ORIGIN = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://lab.esdras.tech").replace(/\/$/, "");
export const BASE_PATH = "/waitless";

export function absoluteUrl(path: string): string {
  const clean = path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  return `${SITE_ORIGIN}${BASE_PATH}${clean}`;
}

export const NOINDEX_METADATA: Metadata = {
  robots: { index: false, follow: false },
};

export function pageMetadata({
  title,
  description,
  path,
  locale,
  noIndex = false,
}: {
  title: string;
  description: string;
  path: string;
  locale: string;
  noIndex?: boolean;
}): Metadata {
  const url = absoluteUrl(path);
  const image = { url: `/waitless/og.${locale}.png`, width: 1200, height: 630, alt: description };
  return {
    title,
    description,
    alternates: { canonical: url },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: "website",
      siteName: "Waitless",
      url,
      title,
      description,
      locale: locale === "pt-BR" ? "pt_BR" : "en_US",
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export function safeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): Record<string, unknown> {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqJsonLd(items: { q: string; a: string }[]): Record<string, unknown> {
  return {
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}
