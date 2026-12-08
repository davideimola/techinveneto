// `pnpm collect`: read every Source, write the Events that changed (ADR-0002).
//
// `pnpm collect --only <organizer>` reads one Organizer's Sources, as a pull request that
// adds or changes it does.

import { readSource } from "./adapters/index.ts";
import type { Window } from "./adapters/window.ts";
import { collect, type SourceResult, sourceName } from "./collect.ts";
import { loadOrganizers } from "./organizers.ts";
import { readEvents, writeEvent } from "./store.ts";

const DAY = 24 * 60 * 60 * 1000;
const ORGANIZERS = "organizers";
const EVENTS = "content/events";

const only = argValue("--only");
const now = Date.now();
// Thirty days back keeps recent Events from being hidden the day after; six months ahead is how
// far recurrences are expanded.
const window: Window = { from: new Date(now - 30 * DAY), to: new Date(now + 183 * DAY) };

const organizers = await loadOrganizers(ORGANIZERS);
const selected = organizers.filter((o) => !only || o.slug === only);
if (only && selected.length === 0) fail(`no Organizer "${only}" in ${ORGANIZERS}/`);

const results: SourceResult[] = await Promise.all(
  selected.flatMap((organizer) =>
    organizer.sources.map(async (source): Promise<SourceResult> => {
      try {
        const events = await readSource(source, window);
        return { organizer, source, events };
      } catch (err) {
        return { organizer, source, error: err instanceof Error ? err.message : String(err) };
      }
    })
  )
);

const existing = await readEvents(EVENTS);
const outcome = collect(results, organizers, existing, window);
for (const e of outcome.changed) await writeEvent(EVENTS, e);

for (const r of results) {
  const name = sourceName(r.organizer, r.source);
  console.log("error" in r ? `✗ ${name}: ${r.error}` : `✓ ${name}: ${r.events.length} events`);
}
console.log(
  `${outcome.created} created, ${outcome.updated} updated, ${outcome.hidden} hidden, ${existing.length} already stored`
);

// A pull request must not merge a Source that cannot be read; the schedule keeps going and
// leaves a failed Source's Events as they were.
const failed = results.filter((r) => "error" in r);
if (only && failed.length > 0) process.exit(1);

function argValue(flag: string): string | undefined {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}
