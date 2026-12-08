// What the site reads at build time: the Event files and the Organizer files the Collector and
// the Moderator keep in the repository (ADR-0001). Nothing here runs in the browser.

import { join } from "node:path";
import { CITIES, ONLINE } from "../../collector/cities.ts";
import type { StoredEvent } from "../../collector/model.ts";
import { loadOrganizers, type Organizer } from "../../collector/organizers.ts";
import { readEvents } from "../../collector/store.ts";
import { lastEvent } from "./communities.ts";
import { collapseSeries } from "./series.ts";

const ROOT = process.cwd();

export { CAPITALS } from "./cities";

export type CitySlug = string;

export function cityName(slug: CitySlug): string {
  return CITIES[slug] ?? slug;
}

/** The facts a page or the map needs about one Event, small enough to send to the browser. */
export interface EventView {
  id: string;
  title: string;
  start: string;
  end: string;
  city: CitySlug;
  cityName: string;
  place?: string;
  organizer: string;
  organizerName: string;
  topics: string[];
  /** Other Organizers whose Sources also listed it: *segnalato anche da*. */
  alsoFrom: string[];
  cancelled: boolean;
  url?: string;
}

let cache: Promise<{ events: StoredEvent[]; organizers: Organizer[] }> | undefined;

function load() {
  cache ??= Promise.all([
    readEvents(join(ROOT, "content/events")),
    loadOrganizers(join(ROOT, "organizers")),
  ]).then(([events, organizers]) => ({ events, organizers }));
  return cache;
}

export async function getOrganizers(): Promise<Organizer[]> {
  return (await load()).organizers;
}

/** Every Event that is shown (Listed or Cancelled), oldest first. */
export async function getShownEvents(): Promise<StoredEvent[]> {
  const { events } = await load();
  return events
    .filter((e) => e.status !== "hidden")
    .sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
}

export async function getEvent(id: string): Promise<StoredEvent | undefined> {
  return (await load()).events.find((e) => e.id === id && e.status !== "hidden");
}

/**
 * The agenda: Events that have not ended a day before the build. The browser drops the ones
 * that end before the visitor's now, so a page built yesterday still opens on today.
 */
export async function getAgenda(city?: CitySlug): Promise<EventView[]> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const organizers = await getOrganizers();
  return (await getShownEvents())
    .filter((e) => new Date(e.end).toISOString() >= since)
    .filter((e) => !city || e.city === city)
    .map((e) => toView(e, organizers));
}

export function toView(e: StoredEvent, organizers: Organizer[]): EventView {
  const name = (slug: string) => organizers.find((o) => o.slug === slug)?.name ?? slug;
  // Who else listed it; a Submission is not an Organizer, so it is not named.
  const others = [...new Set(e.sources.map((s) => s.source.split("/")[0]))].filter(
    (slug) => slug !== e.organizer && slug !== "segnalazioni"
  );
  return {
    id: e.id,
    title: e.title,
    start: e.start,
    end: e.end,
    city: e.city,
    // The town where it is not the capital: "Thiene", filed under Vicenza.
    cityName: e.town ?? cityName(e.city),
    place: e.place,
    organizer: e.organizer,
    organizerName: e.organizerName ?? name(e.organizer),
    alsoFrom: others.map(name),
    topics: e.topics,
    cancelled: e.status === "cancelled",
    url: e.url,
  };
}

/**
 * Upcoming entries per City, and in all of Veneto under `""`, for the City picker: a Series
 * counts once, as its agenda shows it, worked out after the City is chosen.
 */
export async function getCityCounts(): Promise<Record<string, number>> {
  const agenda = await getAgenda();
  const counts: Record<string, number> = { "": collapseSeries(agenda).length };
  for (const city of new Set(agenda.map((e) => e.city))) {
    counts[city] = collapseSeries(agenda.filter((e) => e.city === city)).length;
  }
  return counts;
}

/**
 * The communities of a City page: every Organizer whose home it is, with its next Event and its
 * last one, since the next may be over by the time the page is read.
 */
export async function getCommunities(city: CitySlug) {
  const organizers = (await getOrganizers()).filter((o) => o.city === city);
  const { events } = await load();
  const agenda = await getAgenda();
  return organizers
    .map((o) => ({
      organizer: o,
      next: agenda.find((e) => e.organizer === o.slug),
      last: lastEvent(o.slug, events, Date.now()),
    }))
    .sort((a, b) => a.organizer.name.localeCompare(b.organizer.name, "it"));
}

/** The upcoming Events of every City but this one, Online included: for an empty City page. */
export async function getElsewhere(city: CitySlug): Promise<EventView[]> {
  return (await getAgenda()).filter((e) => e.city !== city);
}

export { ONLINE };
