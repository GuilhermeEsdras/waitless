import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

// Served under lab.esdras.tech/waitless through a rewrite from the Lab project.
const config: NextConfig = {
  basePath: "/waitless",
  poweredByHeader: false,
  reactStrictMode: true,
  // No generated AGENTS.md: the repository's CLAUDE.md is the one working agreement.
  agentRules: false,
  experimental: { agentUpgrade: false, goRoutes: true },
  // LAN testing from other devices: WAITLESS_DEV_HOSTS=192.168.0.10 (comma-separated).
  allowedDevOrigins: process.env.WAITLESS_DEV_HOSTS?.split(",").filter(Boolean) ?? [],
  // The design system is a static Storybook build in public/design-system.
  async redirects() {
    return [{ source: "/design-system", destination: "/design-system/index.html", permanent: false }];
  },
  async headers() {
    return [
      {
        source: "/design-system/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
      },
    ];
  },
};

export default withNextIntl(config);
