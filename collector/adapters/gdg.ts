// The `gdg` Adapter: a chapter on gdg.community.dev, through its public API (ADR-0002). The
// same platform, with the same API, also runs other networks under their own host, such as
// Startup Grind on www.startupgrind.com, so the Source names the host.
//
// The chapter's list gives ids and dates; each Event in the window is then read in detail,
// because only the detail has the venue (with its city), the public link and the Meetup or
// Eventbrite links that tell a republished copy apart (ADR-0008).

import { cityFromPlace, ONLINE } from "../cities.ts";
import type { RawEvent } from "../model.ts";
import { htmlToText } from "../text.ts";
import type { Window } from "./window.ts";

/** The hosts known to run the platform. */
export const GDG_HOSTS = ["gdg.community.dev", "www.startupgrind.com"] as const;

export interface Chapter {
  host: (typeof GDG_HOSTS)[number];
  chapter: number;
}

const FILTERS = "include_cohosted_events=true&visible_on_parent_chapter_only=true";

interface SlimEvent {
  id: number;
  title: string;
  start_date: string;
}

interface Page {
  links: { next: string | null };
  results: SlimEvent[];
}

export interface GdgEvent {
  id: number;
  title: string;
  start_date: string;
  end_date: string;
  status: string;
  is_virtual_event: boolean;
  venue_name: string | null;
  venue_address: string | null;
  venue_city: string | null;
  url: string;
  static_url: string | null;
  meetup_url: string | null;
  eventbrite_url: string | null;
  description: string | null;
}

export type FetchJson = (url: string) => Promise<unknown>;

export async function readGdg(
  { host, chapter }: Chapter,
  window: Window,
  get: FetchJson
): Promise<RawEvent[]> {
  const API = `https://${host}/api`;
  const ids = new Set<number>();
  // Upcoming Events, all of them, then completed ones back to the start of the window, so a
  // past Event is not mistaken for one the chapter stopped listing.
  const upcoming = `${API}/event_slim/for_chapter/${chapter}/?status=Live&${FILTERS}&order=start_date`;
  for await (const e of pages(upcoming, get)) if (inside(e, window)) ids.add(e.id);
  const completed = `${API}/event_slim/for_chapter/${chapter}/?status=Completed&${FILTERS}&order=-start_date&page_size=20`;
  for await (const e of pages(completed, get)) {
    if (new Date(e.start_date) < window.from) break;
    if (inside(e, window)) ids.add(e.id);
  }

  const details = await Promise.all(
    [...ids].map((id) => get(`${API}/event/${id}/`) as Promise<GdgEvent>)
  );
  return details.map(gdgToRaw).sort((a, b) => a.start.getTime() - b.start.getTime());
}

export function gdgToRaw(e: GdgEvent): RawEvent {
  const place = [e.venue_name, e.venue_address, e.venue_city].filter(Boolean).join(", ");
  return {
    externalId: String(e.id),
    title: e.title.trim(),
    start: new Date(e.start_date),
    end: new Date(e.end_date),
    place: place || undefined,
    url: e.url,
    description: e.description ? htmlToText(e.description) : undefined,
    cancelled: /cancel/i.test(e.status),
    ...(e.is_virtual_event ? { city: ONLINE } : cityFromPlace(e.venue_city ?? undefined)),
    links: [e.url, e.static_url, e.meetup_url, e.eventbrite_url].filter((l): l is string => !!l),
  };
}

async function* pages(first: string, get: FetchJson): AsyncGenerator<SlimEvent> {
  for (let url: string | null = first; url; ) {
    const page = (await get(url)) as Page;
    yield* page.results;
    url = page.links.next;
  }
}

function inside(e: SlimEvent, window: Window): boolean {
  const start = new Date(e.start_date);
  return start >= window.from && start < window.to;
}
