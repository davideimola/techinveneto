import { cityName } from "@/lib/content";
import { SITE } from "@/lib/site";
import type { StoredEvent } from "../../collector/model.ts";
import type { Organizer } from "../../collector/organizers.ts";

/**
 * schema.org Event data, so a search for "eventi tech Verona" can show the Event itself. The
 * description comes from a Source, so the JSON is escaped against closing the script tag.
 */
export function EventJsonLd({ e, organizer }: { e: StoredEvent; organizer?: Organizer }) {
  const online = e.city === "online";
  const data = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: e.title,
    startDate: e.start,
    endDate: e.end,
    url: `${SITE}/eventi/${e.id}`,
    image: `${SITE}/eventi/${e.id}/opengraph-image`,
    description: e.description.slice(0, 500) || undefined,
    eventStatus: `https://schema.org/${e.status === "cancelled" ? "EventCancelled" : "EventScheduled"}`,
    eventAttendanceMode: `https://schema.org/${online ? "OnlineEventAttendanceMode" : "OfflineEventAttendanceMode"}`,
    location: online
      ? { "@type": "VirtualLocation", url: e.url ?? `${SITE}/eventi/${e.id}` }
      : {
          "@type": "Place",
          name: e.place ?? e.town ?? cityName(e.city),
          address: {
            "@type": "PostalAddress",
            streetAddress: e.place,
            addressLocality: e.town ?? cityName(e.city),
            addressRegion: "Veneto",
            addressCountry: "IT",
          },
        },
    organizer: {
      "@type": "Organization",
      name: organizer?.name ?? e.organizerName ?? e.organizer,
      url: organizer?.link,
    },
  };
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON with "<" escaped, see above
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
