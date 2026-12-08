// A Submission (ADR-0004): the body of a GitHub issue, written by the issue form or by the
// site's form in the same shape, read back into an Event once the Moderator approves it.
//
// The shape is GitHub's issue-form output: `### Label` then the value, `_No response_` when
// empty, checkboxes as `- [X] Label`.

import { CAPITALS_BY_NAME, cityFromPlace, type Location, ONLINE } from "./cities.ts";
import { newId } from "./collect.ts";
import { type StoredEvent, TOPICS, type Topic } from "./model.ts";
import type { Organizer } from "./organizers.ts";
import { romeIso, slugify } from "./text.ts";

/** The source every Submission is stored under (GLOSSARY: Segnalazioni). */
export const SUBMISSIONS = "segnalazioni/issue";

export const FIELDS = {
  title: "Titolo",
  start: "Inizio",
  end: "Fine",
  place: "Luogo",
  city: "Città",
  organizer: "Chi lo organizza",
  url: "Link all'evento",
  topics: "Temi",
  description: "Descrizione",
  calendar: "Calendario pubblico della community, se c'è",
} as const;

export const CITY_OPTIONS = [
  "Verona",
  "Vicenza",
  "Padova",
  "Venezia",
  "Treviso",
  "Belluno",
  "Rovigo",
  "Online",
  "Altro comune del Veneto",
];

const TOPIC_LABELS: Record<Topic, string> = {
  dev: "Dev",
  maker: "Maker",
  design: "Design",
  dati: "Dati e AI",
  startup: "Startup",
  sicurezza: "Sicurezza",
};

export interface Submission {
  title: string;
  start: Date;
  end: Date;
  place: string;
  city: string;
  town?: string;
  organizer: string;
  url: string;
  topics: Topic[];
  description: string;
  calendar?: string;
}

export type Parsed = { ok: true; submission: Submission } | { ok: false; problems: string[] };

/** Writes a Submission as GitHub's issue form would, so both doors read back the same way. */
export function renderBody(fields: {
  title: string;
  start: string;
  end: string;
  place: string;
  city: string;
  organizer: string;
  url: string;
  topics: Topic[];
  description: string;
  calendar: string;
}): string {
  const section = (label: string, value: string) =>
    `### ${label}\n\n${value.trim() || "_No response_"}`;
  const topics = TOPICS.map(
    (t) => `- [${fields.topics.includes(t) ? "X" : " "}] ${TOPIC_LABELS[t]}`
  ).join("\n");
  return [
    section(FIELDS.title, fields.title),
    section(FIELDS.start, fields.start),
    section(FIELDS.end, fields.end),
    section(FIELDS.place, fields.place),
    section(FIELDS.city, fields.city),
    section(FIELDS.organizer, fields.organizer),
    section(FIELDS.url, fields.url),
    `### ${FIELDS.topics}\n\n${topics}`,
    section(FIELDS.description, fields.description),
    section(FIELDS.calendar, fields.calendar),
  ].join("\n\n");
}

export function parseBody(body: string): Parsed {
  const sections = new Map<string, string>();
  for (const part of body.replace(/\r\n/g, "\n").split(/^### /m).slice(1)) {
    const nl = part.indexOf("\n");
    const label = part.slice(0, nl).trim();
    const value = part.slice(nl + 1).trim();
    sections.set(label, value === "_No response_" ? "" : value);
  }
  const get = (label: string) => sections.get(label) ?? "";
  const problems: string[] = [];

  const title = get(FIELDS.title);
  if (!title) problems.push("manca il titolo");

  const start = romeLocal(get(FIELDS.start));
  if (!start) problems.push(`l'inizio "${get(FIELDS.start)}" non è una data come 2027-01-21 20:30`);
  const endText = get(FIELDS.end);
  let end = endText ? romeLocal(endText) : undefined;
  if (endText && !end) problems.push(`la fine "${endText}" non è una data come 2027-01-21 22:30`);
  if (start && !end) end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  if (start && end && end <= start) problems.push("la fine viene prima dell'inizio");

  const place = get(FIELDS.place);
  const cityLabel = get(FIELDS.city);
  let where: Location | undefined = CAPITALS_BY_NAME[cityLabel]
    ? { city: CAPITALS_BY_NAME[cityLabel] }
    : cityLabel === "Online"
      ? { city: ONLINE }
      : undefined;
  // "Altro comune del Veneto", or a capital whose Place names a town of its province.
  const named = cityFromPlace(place);
  if (!where && cityLabel === "Altro comune del Veneto") where = named;
  else if (where && named?.town && named.city === where.city) where = named;
  if (!where) {
    problems.push(
      `non riconosco la città "${cityLabel}": scegli un capoluogo, oppure scrivi il comune nel luogo`
    );
  }

  const organizer = get(FIELDS.organizer);
  if (!organizer) problems.push("manca chi lo organizza");

  const url = get(FIELDS.url);
  if (!/^https?:\/\/\S+$/.test(url)) problems.push("il link all'evento non è un indirizzo web");

  const topicLines = get(FIELDS.topics);
  const topics = TOPICS.filter((t) =>
    new RegExp(`^- \\[[xX]\\] ${TOPIC_LABELS[t]}$`, "m").test(topicLines)
  );

  if (problems.length > 0 || !start || !end || !where) return { ok: false, problems };
  const calendar = get(FIELDS.calendar);
  return {
    ok: true,
    submission: {
      title,
      start,
      end,
      place,
      city: where.city,
      town: where.town,
      organizer,
      url,
      topics: topics.length > 0 ? topics : ["dev"],
      description: get(FIELDS.description),
      calendar: calendar || undefined,
    },
  };
}

/** The approved Submission as an Event, under the *Segnalazioni* Source. */
export function toEvent(
  s: Submission,
  issue: number,
  organizers: Organizer[],
  taken: Set<string>
): StoredEvent {
  const known = organizers.find(
    (o) => o.name.toLowerCase() === s.organizer.toLowerCase() || o.slug === slugify(s.organizer)
  );
  const start = romeIso(s.start);
  return {
    id: newId(start, s.title, taken),
    title: s.title,
    start,
    end: romeIso(s.end),
    city: s.city,
    town: s.town,
    place: s.place || undefined,
    url: s.url,
    organizer: known?.slug ?? slugify(s.organizer),
    organizerName: known ? undefined : s.organizer,
    topics: s.topics,
    status: "listed",
    sources: [{ source: SUBMISSIONS, externalId: `#${issue}` }],
    description: s.description,
  };
}

/** `2027-01-21 20:30` (or with a `T`), read as Rome's wall clock. */
export function romeLocal(text: string): Date | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2})[:.](\d{2})$/.exec(text.trim());
  if (!m) return undefined;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  // Guess as UTC, then move by Rome's offset at that instant (one step is enough away from the
  // hour that the clocks change).
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const offset = romeIso(new Date(guess)).slice(19);
  const sign = offset.startsWith("-") ? -1 : 1;
  const minutes = sign * (Number(offset.slice(1, 3)) * 60 + Number(offset.slice(4, 6)));
  const date = new Date(guess - minutes * 60 * 1000);
  return Number.isNaN(date.getTime()) ? undefined : date;
}
