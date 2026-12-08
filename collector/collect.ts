// The Collector's core, with no IO: what the Sources said, plus the Events already stored and
// the corrections, gives the Events to write (ADR-0002, ADR-0003, ADR-0008).
//
// Each stored Event is a group of Source entries. A run attaches every entry it reads to its
// group, merges groups that are the same gathering, describes each group from its best entry,
// and applies corrections last.

import type { Window } from "./adapters/window.ts";
import { cityFromPlace, type Location } from "./cities.ts";
import { applyCorrection, type Corrections, listed, NO_CORRECTIONS } from "./corrections.ts";
import { type Comparable, compare, linksIn } from "./duplicates.ts";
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
  merged: number;
  /** Pairs of Event ids that might be the same gathering, for the Moderator. */
  doubts: [string, string][];
}

export function sourceName(organizer: Organizer, source: SourceConfig): string {
  return `${organizer.slug}/${source.id}`;
}

/** One entry read this run, with everything the comparison and the description need. */
interface Entry {
  ref: SourceRef;
  key: string;
  raw: RawEvent;
  /** The Organizer the Event belongs to, after the Source's rules. */
  organizer: Organizer;
  /** The Organizer the Source belongs to. */
  owner: Organizer;
  republishes: boolean;
  /** City and Town: the platform's, else the Place's, else the Organizer's home (ADR-0003). */
  location: Location;
  comparable: Comparable;
}

interface Group {
  existing?: StoredEvent;
  refs: SourceRef[];
  entries: Entry[];
  /** Set when this group turned out to be a copy of another. */
  into?: Group;
  id?: string;
}

export function collect(
  results: SourceResult[],
  organizers: Organizer[],
  existing: StoredEvent[],
  window: Window,
  corrections: Corrections = NO_CORRECTIONS
): Outcome {
  const bySlug = new Map(organizers.map((o) => [o.slug, o]));
  const ids = new Set(existing.map((e) => e.id));
  const outcome: Outcome = {
    changed: [],
    created: 0,
    updated: 0,
    hidden: 0,
    merged: 0,
    doubts: [],
  };

  // Every stored Event is a group; a copy merged earlier stays out of it.
  const groups: Group[] = [];
  const byKey = new Map<string, Group>();
  for (const e of existing) {
    const group: Group = { existing: e, refs: [...e.sources], entries: [], id: e.id };
    groups.push(group);
    if (e.duplicateOf) continue;
    for (const ref of e.sources) byKey.set(sourceKey(ref), group);
  }

  // Attach what each Source said to its group, or start a new one.
  const readOk = new Set<string>();
  const seen = new Set<string>();
  const republishing = new Set<string>();
  for (const result of results) {
    const name = sourceName(result.organizer, result.source);
    if (result.source.republishes) republishing.add(name);
    if ("error" in result) continue;
    readOk.add(name);
    for (const raw of result.events) {
      const entry = toEntry(raw, name, result.organizer, result.source, bySlug);
      seen.add(entry.key);
      let group = byKey.get(entry.key);
      if (!group) {
        group = { refs: [entry.ref], entries: [] };
        groups.push(group);
        byKey.set(entry.key, group);
      }
      group.entries.push(entry);
    }
  }

  mergeDuplicates(groups, corrections, outcome);

  // Describe every live group, and hide what its Sources stopped listing.
  for (const group of groups) {
    if (group.into) continue;
    const before = group.existing;
    let after: StoredEvent | undefined;
    if (group.entries.length > 0) {
      after = describe(group, readOk, seen, republishing);
      if (!group.id) {
        group.id = newId(after.start, after.title, ids);
        ids.add(group.id);
      }
      after.id = group.id;
    } else if (before && vanished(before, readOk, window)) {
      after = { ...before, status: "hidden" };
    } else {
      after = before;
    }
    if (!after) continue;
    after = applyCorrection(after, corrections);
    record(before, after, outcome);
  }

  // A copy merged into another Event is kept, hidden, pointing at the one that stays.
  for (const group of groups) {
    if (!group.into || !group.existing) continue;
    const target = root(group).id;
    const before = group.existing;
    const after: StoredEvent = { ...before, status: "hidden", duplicateOf: target };
    record(before, after, outcome);
  }

  outcome.doubts = outcome.doubts.filter(
    ([a, b]) => !listed(corrections.same, a, b) && !listed(corrections.different, a, b)
  );
  outcome.changed.sort((a, b) => a.id.localeCompare(b.id));
  return outcome;

  function mergeDuplicates(all: Group[], c: Corrections, o: Outcome): void {
    const live = all.filter((g) => !g.existing?.duplicateOf);
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        const a = root(live[i]);
        const b = root(live[j]);
        if (a === b) continue;
        if (a.id && b.id && listed(c.different, a.id, b.id)) continue;
        if (a.id && b.id && listed(c.same, a.id, b.id)) {
          merge(a, b, o);
          continue;
        }
        const verdict = groupVerdict(a, b);
        if (verdict === "same") merge(a, b, o);
        else if (verdict === "doubt" && a.id && b.id) o.doubts.push([a.id, b.id]);
      }
    }
    // Doubts about a group that did not have an id yet are asked on the next run, when it does.
  }
}

/**
 * Compares two groups by what they say this run: the entries read from their Sources, or for a
 * Submission, which no Source reads, its stored facts (ADR-0004). Two descriptions from one
 * Source never match.
 */
function groupVerdict(a: Group, b: Group): "same" | "doubt" | "different" {
  let doubt = false;
  for (const x of facts(a)) {
    for (const y of facts(b)) {
      if (x.source === y.source) continue;
      const v = compare(x.comparable, y.comparable);
      if (v === "same") return "same";
      if (v === "doubt") doubt = true;
    }
  }
  return doubt ? "doubt" : "different";
}

function facts(g: Group): { source: string; comparable: Comparable }[] {
  if (g.entries.length > 0) {
    return g.entries.map((e) => ({ source: e.ref.source, comparable: e.comparable }));
  }
  const e = g.existing;
  if (
    !e ||
    e.status === "hidden" ||
    !e.sources.every((r) => r.source.startsWith("segnalazioni/"))
  ) {
    return [];
  }
  return [
    {
      source: e.sources[0].source,
      comparable: {
        title: e.title,
        start: e.start,
        city: e.city,
        links: [...(e.url ? [e.url] : []), ...linksIn(e.description)],
      },
    },
  ];
}

/**
 * Merges two groups. The one that stays keeps a stored id when it can: a stored Event's file is
 * never renamed, and the other becomes a hidden copy pointing at it.
 */
function merge(a: Group, b: Group, o: Outcome): void {
  let keep = a;
  let drop = b;
  if (!a.id && b.id) [keep, drop] = [b, a];
  else if (a.id && b.id && rank(best(b)) < rank(best(a))) [keep, drop] = [b, a];
  drop.into = keep;
  keep.refs.push(...drop.refs.filter((r) => !keep.refs.some((k) => sourceKey(k) === sourceKey(r))));
  keep.entries.push(...drop.entries);
  drop.entries = [];
  o.merged++;
}

function root(g: Group): Group {
  let r = g;
  while (r.into) r = r.into;
  return r;
}

/**
 * The entry that describes the Event: the Organizer's own Source first, then any other Source
 * that does not republish others, then a republishing one; between equals, the earlier
 * (ADR-0008).
 */
function best(g: Group): Entry | undefined {
  const order = new Map(g.refs.map((r, i) => [sourceKey(r), i]));
  return [...g.entries].sort(
    (x, y) => rank(x) - rank(y) || (order.get(x.key) ?? 0) - (order.get(y.key) ?? 0)
  )[0];
}

function rank(e: Entry | undefined): number {
  if (!e) return 3;
  // A republishing Source loses even when it claims the Event as its own: without a rule, the
  // FabLab's copy of a GDG talk still looks like the FabLab's.
  if (e.republishes) return 2;
  return e.owner.slug === e.organizer.slug ? 0 : 1;
}

function describe(
  group: Group,
  readOk: Set<string>,
  seen: Set<string>,
  republishing: Set<string>
): StoredEvent {
  const winner = best(group) as Entry;
  const raw = winner.raw;
  // The original decides the state: when a Source that does not republish others stopped
  // listing the Event and only a republished copy is left, it is Hidden.
  const originalGone =
    winner.republishes &&
    group.refs.some(
      (r) => !republishing.has(r.source) && readOk.has(r.source) && !seen.has(sourceKey(r))
    );
  const status = originalGone ? "hidden" : raw.cancelled ? "cancelled" : "listed";
  return {
    id: group.id ?? "",
    title: raw.title,
    start: romeIso(raw.start),
    end: romeIso(raw.end),
    city: winner.location.city,
    town: winner.location.town,
    place: raw.place,
    url: raw.url,
    organizer: winner.organizer.slug,
    topics: winner.organizer.topics,
    status,
    sources: [winner.ref, ...group.refs.filter((r) => sourceKey(r) !== winner.key)],
    description: raw.description ?? "",
  };
}

/**
 * A Collector never deletes: what a Source stopped listing becomes Hidden, but only when every
 * Source that carried it was read this run, only inside the window it was asked about, and only
 * while it has not happened yet.
 */
function vanished(e: StoredEvent, readOk: Set<string>, window: Window): boolean {
  if (e.status === "hidden") return false;
  // Many feeds (Meetup's among them) list only upcoming Events: one that has ended drops out of
  // the feed without being cancelled, and its page must keep working.
  if (Date.parse(e.end) < (window.now ?? new Date()).getTime()) return false;
  if (!e.sources.every((ref) => readOk.has(ref.source))) return false;
  const start = new Date(e.start);
  return start >= window.from && start < window.to;
}

function record(before: StoredEvent | undefined, after: StoredEvent, o: Outcome): void {
  if (before && JSON.stringify(before) === JSON.stringify(after)) return;
  o.changed.push(after);
  if (!before) o.created++;
  else if (after.status === "hidden" && before.status !== "hidden") o.hidden++;
  else o.updated++;
}

function toEntry(
  raw: RawEvent,
  name: string,
  owner: Organizer,
  source: SourceConfig,
  bySlug: Map<string, Organizer>
): Entry {
  const ref: SourceRef = {
    source: name,
    externalId: raw.externalId,
    recurrenceId: raw.recurrenceId,
  };
  const organizer = organizerOf(raw, owner, source, bySlug);
  const start = romeIso(raw.start);
  const location: Location = raw.city
    ? { city: raw.city, town: raw.town }
    : (cityFromPlace(raw.place) ?? { city: organizer.city, town: organizer.town });
  return {
    ref,
    key: sourceKey(ref),
    raw,
    organizer,
    owner,
    republishes: source.republishes,
    location,
    comparable: {
      title: raw.title,
      start,
      city: location.city,
      links: [...(raw.links ?? []), ...(raw.url ? [raw.url] : []), ...linksIn(raw.description)],
    },
  };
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
export function newId(start: string, title: string, taken: Set<string>): string {
  const base = `${start.slice(0, 10)}-${slugify(title)}`;
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  return id;
}
