// Organizer files in `organizers/`, read and checked (ADR-0002).

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { parse } from "yaml";
import { z } from "zod";
import { GDG_HOSTS } from "./adapters/gdg.ts";
import { isCity, resolveCity } from "./cities.ts";
import { TOPICS } from "./model.ts";

const Rule = z.strictObject({
  /** A case-insensitive regular expression on the Event's title. */
  title: z.string(),
  /** The slug of the Organizer the matching Events belong to. */
  organizer: z.string(),
});

const common = {
  id: z.string().regex(/^[a-z0-9-]+$/),
  /** This Source carries other Organizers' Events too (ADR-0008). */
  republishes: z.boolean().default(false),
  rules: z.array(Rule).default([]),
};

const Source = z.discriminatedUnion("adapter", [
  z.strictObject({ ...common, adapter: z.literal("ical"), url: z.url() }),
  /** A chapter on gdg.community.dev, or on another host of the same platform, by its numeric id. */
  z.strictObject({
    ...common,
    adapter: z.literal("gdg"),
    host: z.enum(GDG_HOSTS).default("gdg.community.dev"),
    chapter: z.number().int().positive(),
  }),
  /** A group on meetup.com, by the slug in its address. */
  z.strictObject({ ...common, adapter: z.literal("meetup"), group: z.string().regex(/^[\w-]+$/) }),
]);

const Organizer = z.strictObject({
  name: z.string(),
  city: z.string().refine(isCity, "not a known City"),
  description: z.string(),
  link: z.url().optional(),
  topics: z.array(z.enum(TOPICS)).min(1),
  sources: z.array(Source).default([]),
});

export type SourceConfig = z.infer<typeof Source>;
/**
 * An Organizer as the Collector uses it: its home written as a City or any town of Veneto
 * (`thiene`), resolved to the City whose page lists it and the town.
 */
export type Organizer = z.infer<typeof Organizer> & { slug: string; town?: string };

export function parseOrganizer(slug: string, text: string): Organizer {
  const result = Organizer.safeParse(parse(text));
  if (!result.success) {
    throw new Error(`organizers/${slug}.yaml: ${z.prettifyError(result.error)}`);
  }
  const home = resolveCity(result.data.city) ?? { city: result.data.city };
  return { ...result.data, city: home.city, town: home.town, slug };
}

export async function loadOrganizers(dir: string): Promise<Organizer[]> {
  const files = (await readdir(dir)).filter((f) => f.endsWith(".yaml")).sort();
  const organizers = await Promise.all(
    files.map(async (f) =>
      parseOrganizer(f.replace(/\.yaml$/, ""), await readFile(join(dir, f), "utf8"))
    )
  );
  const slugs = new Set(organizers.map((o) => o.slug));
  for (const o of organizers) {
    for (const s of o.sources) {
      for (const r of s.rules) {
        if (!slugs.has(r.organizer)) {
          throw new Error(
            `organizers/${o.slug}.yaml: rule points at unknown Organizer "${r.organizer}"`
          );
        }
      }
    }
  }
  return organizers;
}
