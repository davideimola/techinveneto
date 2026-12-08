// Event files in `content/events/<year>/<id>.md`: front matter for the facts, Markdown below
// for the description (ADR-0002). The serialisation is deterministic, so an unchanged Event
// writes the same bytes and the Collector commits nothing.

import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parse, stringify } from "yaml";
import type { StoredEvent } from "./model.ts";

const FENCE = "---";

export function serializeEvent(e: StoredEvent): string {
  const front: Record<string, unknown> = {
    id: e.id,
    title: e.title,
    start: e.start,
    end: e.end,
    city: e.city,
    town: e.town,
    place: e.place,
    url: e.url,
    organizer: e.organizer,
    organizerName: e.organizerName,
    topics: e.topics,
    status: e.status,
    sources: e.sources.map((s) => ({
      source: s.source,
      externalId: s.externalId,
      recurrenceId: s.recurrenceId,
    })),
    duplicateOf: e.duplicateOf,
  };
  const yaml = stringify(dropUndefined(front), { lineWidth: 0 });
  const body = e.description.trim();
  return `${FENCE}\n${yaml}${FENCE}\n${body ? `\n${body}\n` : ""}`;
}

export function parseEvent(text: string): StoredEvent {
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text);
  if (!match) throw new Error("an Event file starts with a front matter block");
  const front = parse(match[1]) as Omit<StoredEvent, "description">;
  return { ...front, description: match[2].trim() };
}

export function eventPath(root: string, id: string): string {
  return join(root, id.slice(0, 4), `${id}.md`);
}

export async function readEvents(root: string): Promise<StoredEvent[]> {
  const events: StoredEvent[] = [];
  let years: string[];
  try {
    years = await readdir(root);
  } catch {
    return events;
  }
  for (const year of years.sort()) {
    if (!/^\d{4}$/.test(year)) continue;
    for (const file of (await readdir(join(root, year))).sort()) {
      if (!file.endsWith(".md")) continue;
      events.push(parseEvent(await readFile(join(root, year, file), "utf8")));
    }
  }
  return events;
}

export async function writeEvent(root: string, e: StoredEvent): Promise<void> {
  const path = eventPath(root, e.id);
  await mkdir(join(root, e.id.slice(0, 4)), { recursive: true });
  await writeFile(path, serializeEvent(e));
}

function dropUndefined(o: Record<string, unknown>): Record<string, unknown> {
  return JSON.parse(JSON.stringify(o));
}
