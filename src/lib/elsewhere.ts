// What an empty City page offers instead of its agenda: Events elsewhere, Online first because
// they are the only ones a visitor anywhere can reach, then the rest of Veneto by date.

import { collapseSeries, type SeriesCandidate, type SeriesEntry } from "./series.ts";

/** Enough to give the visitor somewhere to go, few enough not to become a second agenda. */
const LIMIT = 5;

export function elsewhere<T extends SeriesCandidate & { city: string }>(
  events: T[],
  now: number
): SeriesEntry<T>[] {
  const byDate = (a: T, b: T) => a.start.localeCompare(b.start);
  // A Cancelled Event stays on its own City's agenda, but it is nowhere to go.
  const upcoming = events.filter((e) => !e.cancelled && Date.parse(e.end) >= now).sort(byDate);
  // A Series is one entry, as on the agenda.
  const entries = collapseSeries(upcoming);
  const online = entries.filter((e) => e.city === "online");
  const others = entries.filter((e) => e.city !== "online");
  return [...online, ...others].slice(0, LIMIT);
}
