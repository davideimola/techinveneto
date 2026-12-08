// The `meetup` Adapter: a group on meetup.com (ADR-0002).
//
// The group's public iCal feed lists its Events but gives no place, so each Event in the window
// is then read on its public page, whose schema.org JSON-LD says whether it is online and where
// it is. No API and no token: Meetup's API needs OAuth.

import { CITY_BY_PROVINCE_CODE, cityFromPlace, type Location, ONLINE } from "../cities.ts";
import type { RawEvent } from "../model.ts";
import { parseIcal } from "./ical.ts";
import type { Window } from "./window.ts";

export type FetchText = (url: string) => Promise<string>;

interface Place {
  "@type": "Place";
  name?: string;
  address?: {
    streetAddress?: string;
    addressLocality?: string;
    addressRegion?: string;
  };
}

interface JsonLdEvent {
  "@type": string;
  eventAttendanceMode?: string;
  location?: Place | { "@type": string } | Array<Place | { "@type": string }>;
}

export async function readMeetup(
  group: string,
  window: Window,
  get: FetchText
): Promise<RawEvent[]> {
  const feedUrl = `https://www.meetup.com/${group}/events/ical/`;
  const feed = await get(feedUrl);
  // An empty or broken answer is a failure, not an empty calendar (ADR-0002).
  if (!feed.includes("BEGIN:VCALENDAR"))
    throw new Error(`${feedUrl}: did not answer with a calendar`);
  const events = parseIcal(feed, window);
  return Promise.all(
    events.map(async (e) => {
      if (!e.url) return e;
      const page = eventOn(await get(e.url));
      if (!page) throw new Error(`${e.url}: has no Event in its JSON-LD`);
      return { ...e, ...where(page), links: [e.url] };
    })
  );
}

/** The schema.org Event among a page's JSON-LD blocks. */
function eventOn(html: string): JsonLdEvent | undefined {
  const blocks = html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g);
  for (const [, json] of blocks) {
    const parsed: unknown = JSON.parse(json);
    for (const item of Array.isArray(parsed) ? parsed : [parsed]) {
      if (/Event$/.test((item as JsonLdEvent)["@type"] ?? "")) return item as JsonLdEvent;
    }
  }
  return undefined;
}

/** The place and Location an Event's JSON-LD gives (ADR-0003, step 1). */
function where(e: JsonLdEvent): Pick<RawEvent, "place" | "city" | "town"> {
  const locations = [e.location ?? []].flat();
  const venue = locations.find((l): l is Place => l["@type"] === "Place");
  if (!venue) return /Online/.test(e.eventAttendanceMode ?? "") ? { city: ONLINE } : {};

  const { streetAddress, addressLocality, addressRegion } = venue.address ?? {};
  // Meetup repeats the locality and the region at the end of the street address.
  const street = streetAddress?.replace(`, ${addressLocality}, ${addressRegion}`, "");
  const place = [venue.name, street].filter(Boolean).join(", ") || undefined;
  const regional = addressRegion && CITY_BY_PROVINCE_CODE[addressRegion];
  const location: Location | undefined =
    cityFromPlace(place) ??
    cityFromPlace(addressLocality) ??
    (regional ? { city: regional } : undefined);
  return { place, ...location };
}
