// A Series (GLOSSARY): the Events of one Organizer that share a title, three or more of them
// still to come and not Cancelled. Worked out from the Events shown, never stored.

import { formatWeekday, romeDay } from "./format.ts";

/** What grouping needs to know about an Event. */
export interface SeriesCandidate {
  id: string;
  title: string;
  organizer: string;
  start: string;
  end: string;
  cancelled: boolean;
}

/** An agenda entry: an Event, standing for its whole Series when it has one. */
export type SeriesEntry<T> = T & { series?: SeriesInfo };

export interface SeriesInfo {
  /** How many other dates of the Series are still to come. */
  more: number;
  /** `ogni 2° e 4° giovedì`, when every date fits one. */
  rhythm?: string;
}

const DAY = 24 * 60 * 60 * 1000;

/**
 * The rhythm of a Series in the words of the interface, worked out from its dates: the same
 * weekday every week (`ogni giovedì`) or on the same weeks of the month (`ogni 2° e 4° giovedì`,
 * `ogni ultimo venerdì`). Only when every date fits and none is missing; otherwise nothing.
 */
export function rhythm(starts: string[]): string | undefined {
  const days = [...new Set(starts.map((s) => romeDay(s)))].sort();
  if (days.length < 2) return undefined;
  const dates = days.map((d) => new Date(`${d}T12:00:00Z`));
  const weekday = dates[0].getUTCDay();
  if (dates.some((d) => d.getUTCDay() !== weekday)) return undefined;
  const name = formatWeekday(`${days[0]}T12:00:00Z`);

  if (dates.every((d, i) => i === 0 || d.getTime() - dates[i - 1].getTime() === 7 * DAY)) {
    return `ogni ${name}`;
  }

  // Each date by its week of the month, counted in numbers or, for a fifth week, as the last.
  const asNumber = (d: Date): Week => Math.ceil(d.getUTCDate() / 7);
  const asLast = (d: Date): Week => (isLast(d) ? "last" : asNumber(d));
  for (const label of [asNumber, asLast]) {
    const labels = dates.map(label);
    const weeks = [...new Set(labels)];
    if (weeks.includes(5)) continue;
    // A weekly Series that skipped a date fits some weeks of a month too. A monthly one shows
    // every one of its weeks within a single month, and spans more than one.
    const months = new Map<string, Week[]>();
    dates.forEach((d, i) => {
      const month = d.toISOString().slice(0, 7);
      months.set(month, [...(months.get(month) ?? []), labels[i]]);
    });
    if (months.size < 2) continue;
    if (![...months.values()].some((m) => weeks.every((w) => m.includes(w)))) continue;
    const expected = weekdaysBetween(dates[0], dates[dates.length - 1], weekday).filter((d) =>
      weeks.includes(label(d))
    );
    if (expected.length === dates.length) return `ogni ${ordinals(weeks, weekday)} ${name}`;
  }
  return undefined;
}

type Week = number | "last";

function isLast(d: Date): boolean {
  return new Date(d.getTime() + 7 * DAY).getUTCMonth() !== d.getUTCMonth();
}

/** Every date on `weekday` from `from` to `to`, both included. */
function weekdaysBetween(from: Date, to: Date, weekday: number): Date[] {
  const out: Date[] = [];
  for (let t = from.getTime(); t <= to.getTime(); t += DAY) {
    const d = new Date(t);
    if (d.getUTCDay() === weekday) out.push(d);
  }
  return out;
}

/** `primo`, or `2° e 4°`; feminine for Sunday, the one feminine weekday. */
function ordinals(weeks: Week[], weekday: number): string {
  const feminine = weekday === 0;
  const sorted = [...weeks].sort((a, b) => order(a) - order(b));
  const word = (w: Week, alone: boolean) => {
    if (w === "last") return feminine ? "ultima" : "ultimo";
    if (!alone) return `${w}${feminine ? "ª" : "°"}`;
    return (feminine ? FEMININE : MASCULINE)[w - 1];
  };
  if (sorted.length === 1) return word(sorted[0], true);
  const parts = sorted.map((w) => word(w, false));
  return `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
}

const MASCULINE = ["primo", "secondo", "terzo", "quarto"];
const FEMININE = ["prima", "seconda", "terza", "quarta"];

function order(w: Week): number {
  return w === "last" ? 5 : w;
}

const MIN_DATES = 3;

/** Same Organizer, same title once case, accents and punctuation are set aside. */
function seriesKey(e: SeriesCandidate): string {
  const title = e.title
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  return `${e.organizer}|${title}`;
}

/** The Series among `events`, by key, each with its dates in order. */
function groupSeries<T extends SeriesCandidate>(events: T[]): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const e of events) {
    if (e.cancelled) continue;
    const key = seriesKey(e);
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  for (const [key, dates] of groups) {
    if (dates.length < MIN_DATES) groups.delete(key);
    else dates.sort((a, b) => a.start.localeCompare(b.start));
  }
  return groups;
}

/**
 * The agenda's entries: every Event still to come, with each Series reduced to its next date.
 * A Cancelled date leaves its Series and stays on its own.
 */
export function collapseSeries<T extends SeriesCandidate>(events: T[]): SeriesEntry<T>[] {
  const groups = groupSeries(events);
  const out: SeriesEntry<T>[] = [];
  for (const e of events) {
    const dates = e.cancelled ? undefined : groups.get(seriesKey(e));
    if (!dates) out.push(e);
    else if (dates[0] === e) {
      out.push({ ...e, series: { more: dates.length - 1, rhythm: rhythmOf(dates) } });
    }
  }
  return out;
}

/**
 * The Series `event` is in, among the Events still to come: its other dates, in order, and its
 * rhythm. Nothing for an Event in none, a Cancelled date, or a date already over.
 */
export function seriesOf<T extends SeriesCandidate>(
  event: SeriesCandidate,
  events: T[]
): { others: T[]; rhythm?: string } | undefined {
  if (event.cancelled) return undefined;
  const dates = groupSeries(events).get(seriesKey(event));
  if (!dates?.some((e) => e.id === event.id)) return undefined;
  return { others: dates.filter((e) => e.id !== event.id), rhythm: rhythmOf(dates) };
}

function rhythmOf(dates: SeriesCandidate[]): string | undefined {
  return rhythm(dates.map((d) => d.start));
}
