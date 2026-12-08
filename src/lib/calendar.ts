// The Calendars visitors subscribe to (ADR-0005): Listed and Cancelled Events from 30 days ago
// to six months ahead, each with a UID of the site's own.

import ical, { type ICalCalendar, ICalEventStatus } from "ical-generator";
import type { StoredEvent } from "../../collector/model.ts";
import type { Organizer } from "../../collector/organizers.ts";
import { cityName, getOrganizers, getShownEvents } from "./content";
import { SITE } from "./site";

const DAY = 24 * 60 * 60 * 1000;

/** One Event, as a file to save, with the same UID as in the Calendars. */
export async function eventCalendar(id: string): Promise<Response> {
  const organizers = await getOrganizers();
  const e = (await getShownEvents()).find((x) => x.id === id);
  const cal = ical({ name: "Tech in Veneto", timezone: "Europe/Rome" });
  if (e) addEvent(cal, e, organizers);
  return new Response(cal.toString(), {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `attachment; filename="${id}.ics"`,
    },
  });
}

export async function calendarFor(city?: string): Promise<Response> {
  const from = Date.now() - 30 * DAY;
  const to = Date.now() + 183 * DAY;
  const organizers = await getOrganizers();
  const name = city ? `Tech in Veneto: ${cityName(city)}` : "Tech in Veneto";
  const cal = ical({
    name,
    description: city
      ? `Gli eventi tech di ${cityName(city)} e provincia, da techinveneto.it`
      : "Gli eventi tech del Veneto, da techinveneto.it",
    timezone: "Europe/Rome",
    ttl: 60 * 60,
    url: city ? `${SITE}/${city}` : SITE,
  });

  for (const e of await getShownEvents()) {
    const start = Date.parse(e.start);
    if (start < from || start > to) continue;
    if (city && e.city !== city) continue;
    addEvent(cal, e, organizers);
  }

  return new Response(cal.toString(), {
    headers: { "content-type": "text/calendar; charset=utf-8" },
  });
}

function addEvent(cal: ICalCalendar, e: StoredEvent, organizers: Organizer[]): void {
  const page = `${SITE}/eventi/${e.id}`;
  const organizer =
    organizers.find((o) => o.slug === e.organizer)?.name ?? e.organizerName ?? e.organizer;
  cal.createEvent({
    id: `${e.id}@techinveneto.it`,
    start: new Date(e.start),
    end: new Date(e.end),
    timezone: "Europe/Rome",
    summary: e.title,
    location: e.place ?? e.town ?? cityName(e.city),
    description: `${organizer}\n${e.url ?? page}\n\n${e.description}`.trim(),
    url: page,
    status: e.status === "cancelled" ? ICalEventStatus.CANCELLED : ICalEventStatus.CONFIRMED,
  });
}
