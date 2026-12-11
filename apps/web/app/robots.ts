import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/waitless", "/waitless/docs", "/waitless/status", "/waitless/for", "/waitless/new"],
      disallow: [
        "/waitless/admin",
        "/waitless/app",
        "/waitless/account",
        "/waitless/signin",
        "/waitless/invite",
        "/waitless/t/",
        "/waitless/console/",
        "/waitless/display",
        "/waitless/poster/",
        "/waitless/join/",
        "/waitless/offline",
      ],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
