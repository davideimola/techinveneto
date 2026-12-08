import type { MetadataRoute } from "next";
import { CAPITALS } from "@/lib/cities";
import { getShownEvents } from "@/lib/content";
import { SITE } from "@/lib/site";

// Every page a search engine should know: the home, the City pages, every shown Event.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const events = await getShownEvents();
  return [
    { url: SITE, changeFrequency: "hourly", priority: 1 },
    ...CAPITALS.map((city) => ({
      url: `${SITE}/${city}`,
      changeFrequency: "hourly" as const,
      priority: 0.8,
    })),
    { url: `${SITE}/calendario`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE}/segnala`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE}/come-funziona`, changeFrequency: "monthly", priority: 0.4 },
    ...events.map((e) => ({
      url: `${SITE}/eventi/${e.id}`,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
  ];
}
