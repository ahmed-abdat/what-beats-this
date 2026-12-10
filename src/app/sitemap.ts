import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://what-beats-this.vercel.app",
      changeFrequency: "daily",
      priority: 1,
    },
  ];
}
