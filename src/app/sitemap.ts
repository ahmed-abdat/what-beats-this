import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://whatbeats.hululsoft.mr",
      changeFrequency: "daily",
      priority: 1,
    },
  ];
}
