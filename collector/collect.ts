// The Collector's core, with no IO: what the Sources said, plus the Events already stored,
// gives the Events to write (ADR-0002, ADR-0003).
//
// Duplicates across Sources (ADR-0008) and corrections.yaml come next; today every Event has
// exactly one Source.

import type { Window } from "./adapters/window.ts";
import { cityFromPlace } from "./cities.ts";
import type { RawEvent, SourceRef, StoredEvent } from "./model.ts";
import { sourceKey } from "./model.ts";
import type { Organizer, SourceConfig } from "./organizers.ts";
import { romeIso, slugify } from "./text.ts";

/** One Source's answer on this run: its Events, or why it could not be read. */
export type SourceResult =
  | { organizer: Organizer; source: SourceConfig; events: RawEvent[] }
  | { organizer: Organizer; source: SourceConfig; error: string };

export interface Outcome {
  /** Every Event whose file must be written, new or changed. */
  changed: StoredEvent[];
  created: number;
  updated: number;
  hidden: number;
}

export function sourceName(organizer: Organizer, source: SourceConfig): string {
  return `${organizer.slug}/${source.id}`;
}

export function collect(
  results: SourceResult[],
  organizers: Organizer[],
  existing: StoredEvent[],
  window: Window
): Outcome {
  const bySlug = new Map(organizers.map((o) => [o.slug, o]));
  const byKey = new Map<string, StoredEvent>();
  for (const e of existing) for (const ref of e.sources) byKey.set(sourceKey(ref), e);
  const ids = new Set(existing.map((e) => e.id));

  const seen = new Set<string>();
  const readOk = new Set<string>();
  const outcome: Outcome = { changed: [], created: 0, updated: 0, hidden: 0 };
  const touched = new Map<string, StoredEvent>();

  for (const result of results) {
    const name = sourceName(result.organizer, result.source);
    if ("error" in result) continue;
    readOk.add(name);

    for (const raw of result.events) {
      const ref: SourceRef = {
        source: name,
        externalId: raw.externalId,
        recurrenceId: raw.recurrenceId,
      };
      const key = sourceKey(ref);
      seen.add(key);

      const organizer = organizerOf(raw, result.organizer, result.source, bySlug);
      const fields = {
        title: raw.title,
        start: romeIso(raw.start),
        end: romeIso(raw.end),
        city: raw.city ?? cityFromPlace(raw.place) ?? organizer.city,
        place: raw.place,
        url: raw.url,
        organizer: organizer.slug,
        topics: organizer.topics,
        status: raw.cancelled ? ("cancelled" as const) : ("listed" as const),
        description: raw.description ?? "",
      };

      const before = byKey.get(key);
      if (!before) {
        const id = newId(fields.start, raw.title, ids);
        ids.add(id);
        const created: StoredEvent = { id, ...fields, sources: [ref] };
        byKey.set(key, created);
        touched.set(id, created);
        outcome.created++;
        continue;
      }
      const after: StoredEvent = { ...before, ...fields };
      if (!same(before, after)) {
        touched.set(after.id, after);
        byKey.set(key, after);
        outcome.updated++;
      }
    }
  }

  // A Collector never deletes: what a Source stopped listing becomes Hidden, but only when every
  // Source that carried it was read this run, and only inside the window it was asked about.
  for (const e of existing) {
    const current = touched.get(e.id) ?? e;
    if (current.status === "hidden") continue;
    if (e.sources.some((ref) => seen.has(sourceKey(ref)))) continue;
    if (!e.sources.every((ref) => readOk.has(ref.source))) continue;
    const start = new Date(e.start);
    if (start < window.from || start >= window.to) continue;
    touched.set(e.id, { ...current, status: "hidden" });
    outcome.hidden++;
  }

  outcome.changed = [...touched.values()].sort((a, b) => a.id.localeCompare(b.id));
  return outcome;
}

function organizerOf(
  raw: RawEvent,
  owner: Organizer,
  source: SourceConfig,
  bySlug: Map<string, Organizer>
): Organizer {
  for (const rule of source.rules) {
    if (new RegExp(rule.title, "i").test(raw.title)) {
      const target = bySlug.get(rule.organizer);
      if (target) return target;
    }
  }
  return owner;
}

/** `2026-12-17-talk-intelligenza-artificiale`, with `-2`, `-3` when the day already has it. */
function newId(start: string, title: string, taken: Set<string>): string {
  const base = `${start.slice(0, 10)}-${slugify(title)}`;
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  return id;
}

function same(a: StoredEvent, b: StoredEvent): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
