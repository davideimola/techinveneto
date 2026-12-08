// `corrections.yaml`: every hand decision about an Event, applied after every Source, so a
// Source never overwrites one (ADR-0008).

import { readFile } from "node:fs/promises";
import { parse } from "yaml";
import { z } from "zod";
import { isCity, resolveCity } from "./cities.ts";
import { type StoredEvent, TOPICS } from "./model.ts";

const Pair = z.tuple([z.string(), z.string()]);

const EventCorrection = z.strictObject({
  title: z.string().optional(),
  city: z.string().refine(isCity, "not a known City").optional(),
  organizer: z.string().optional(),
  topics: z.array(z.enum(TOPICS)).min(1).optional(),
  place: z.string().optional(),
  url: z.url().optional(),
  /** Never show this Event, whatever its Sources say. */
  hidden: z.boolean().optional(),
});

const Corrections = z.strictObject({
  /** By Event id. */
  events: z.record(z.string(), EventCorrection).default({}),
  /** Pairs of Event ids that are the same gathering. */
  same: z.array(Pair).default([]),
  /** Pairs of Event ids that are not, however alike they look. */
  different: z.array(Pair).default([]),
});

export type Corrections = z.infer<typeof Corrections>;

export const NO_CORRECTIONS: Corrections = { events: {}, same: [], different: [] };

export function parseCorrections(text: string): Corrections {
  const result = Corrections.safeParse(parse(text) ?? {});
  if (!result.success) throw new Error(`corrections.yaml: ${z.prettifyError(result.error)}`);
  return result.data;
}

export async function loadCorrections(path: string): Promise<Corrections> {
  try {
    return parseCorrections(await readFile(path, "utf8"));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return NO_CORRECTIONS;
    throw err;
  }
}

export function applyCorrection(e: StoredEvent, c: Corrections): StoredEvent {
  const fix = c.events[e.id];
  if (!fix) return e;
  const { hidden, city, ...fields } = fix;
  // A City or any town: `roncade` files the Event under Treviso, as Roncade.
  const where = city ? resolveCity(city) : undefined;
  return {
    ...e,
    ...fields,
    ...(where ? { city: where.city, town: where.town } : {}),
    status: hidden ? "hidden" : e.status,
  };
}

/** Whether a pair of ids appears in a list of pairs, in either order. */
export function listed(pairs: [string, string][], a: string, b: string): boolean {
  return pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}
