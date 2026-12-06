import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Waitless",
    short_name: "Waitless",
    description: "Leave the line. Keep your place.",
    categories: ["business", "productivity", "utilities"],
    start_url: "/waitless",
    scope: "/waitless",
    display: "standalone",
    background_color: "#f8f9fb",
    theme_color: "#2f4ae0",
    icons: [
      { src: "/waitless/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/waitless/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/waitless/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/waitless/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/waitless/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
