import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Netrixo",
    short_name: "Netrixo",
    start_url: "/",
    display: "standalone",
    background_color: "#F5F7FA",
    theme_color: "#0C3B30",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
