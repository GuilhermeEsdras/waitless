import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { USE_CASES } from "@/lib/useCases";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    {
      url: absoluteUrl("/"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: absoluteUrl("/for"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    ...USE_CASES.map(({ slug }) => ({
      url: absoluteUrl(`/for/${slug}`),
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    {
      url: absoluteUrl("/new"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: absoluteUrl("/docs"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: absoluteUrl("/status"),
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.6,
    },
  ];
}
