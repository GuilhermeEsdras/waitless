// Bundles apps/web/worker/sw.ts into public/sw.js with precache revisions for the offline shell.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";

const root = resolve(import.meta.dirname, "..");

function revisionFor(relativePath, fallbackSeed) {
  const full = resolve(root, relativePath);
  if (!existsSync(full)) return fallbackSeed;
  return createHash("sha256").update(readFileSync(full)).digest("hex").slice(0, 12);
}

const pkgRevision = revisionFor("package.json", "1");
const precacheEntries = [
  { url: "/waitless/offline", revision: revisionFor("app/offline/page.tsx", pkgRevision) },
  { url: "/waitless/icon-192.png", revision: revisionFor("public/icon-192.png", pkgRevision) },
  { url: "/waitless/icon-512.png", revision: revisionFor("public/icon-512.png", pkgRevision) },
  { url: "/waitless/favicon.svg", revision: revisionFor("public/favicon.svg", pkgRevision) },
  { url: "/waitless/manifest.webmanifest", revision: revisionFor("app/manifest.ts", pkgRevision) },
];

await build({
  entryPoints: [resolve(root, "worker/sw.ts")],
  outfile: resolve(root, "public/sw.js"),
  bundle: true,
  minify: process.env.NODE_ENV === "production",
  format: "iife",
  target: "es2022",
  define: {
    "self.__WB_MANIFEST": JSON.stringify(precacheEntries),
  },
});
