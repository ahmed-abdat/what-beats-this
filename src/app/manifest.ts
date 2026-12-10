import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "What Beats This?",
    short_name: "What Beats This",
    description: "Snap it. Beat it. Take the throne.",
    start_url: "/",
    display: "standalone",
    background_color: "#0d0b08",
    theme_color: "#0d0b08",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
