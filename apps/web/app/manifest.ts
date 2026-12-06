import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Waitless",
    short_name: "Waitless",
    start_url: "/waitless",
    scope: "/waitless",
    display: "standalone",
    background_color: "#f8f9fb",
    theme_color: "#2f4ae0",
    icons: [
      { src: "/waitless/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/waitless/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
