// `pnpm collect`: read every Source, write the Events that changed (ADR-0002).
//
// `pnpm collect --only <organizer>` reads one Organizer's Sources, as a pull request that
// adds or changes it does.

import { readFile, writeFile } from "node:fs/promises";
import { readSource } from "./adapters/index.ts";
import type { Window } from "./adapters/window.ts";
import { collect, type SourceResult, sourceName } from "./collect.ts";
import { loadCorrections } from "./corrections.ts";
import { broken, brokenIssue, type Failing, track } from "./health.ts";
import { loadOrganizers } from "./organizers.ts";
import { readEvents, writeEvent } from "./store.ts";

const DAY = 24 * 60 * 60 * 1000;
const ORGANIZERS = "organizers";
const EVENTS = "content/events";
const CORRECTIONS = "corrections.yaml";
const FAILING = "failing-sources.json";

const only = argValue("--only");
const now = Date.now();
// Thirty days back keeps recent Events from being hidden the day after; six months ahead is how
// far recurrences are expanded.
const window: Window = {
  from: new Date(now - 30 * DAY),
  to: new Date(now + 183 * DAY),
  now: new Date(now),
};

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
const corrections = await loadCorrections(CORRECTIONS);
const outcome = collect(results, organizers, existing, window, corrections);
for (const e of outcome.changed) await writeEvent(EVENTS, e);

for (const r of results) {
  const name = sourceName(r.organizer, r.source);
  console.log("error" in r ? `✗ ${name}: ${r.error}` : `✓ ${name}: ${r.events.length} events`);
}
console.log(
  `${outcome.created} created, ${outcome.updated} updated, ${outcome.hidden} hidden, ${outcome.merged} merged, ${existing.length} already stored`
);
for (const [a, b] of outcome.doubts) console.log(`? ${a} and ${b} might be the same Event`);

// The Action turns this into the *Possibili doppioni* issue (ADR-0008).
if (process.env.DOUBTS_FILE) await writeFile(process.env.DOUBTS_FILE, doubtsBody(outcome.doubts));

function doubtsBody(doubts: [string, string][]): string {
  if (doubts.length === 0) return "";
  const link = (id: string) =>
    `[\`${id}\`](https://github.com/davideimola/techinveneto/blob/main/content/events/${id.slice(0, 4)}/${id}.md)`;
  return [
    "Il Collector ha trovato coppie di eventi che potrebbero essere lo stesso evento.",
    "Per ognuna, aggiungi la coppia a `same` o a `different` in `corrections.yaml`.",
    "Questa issue si aggiorna da sola a ogni esecuzione.",
    "",
    ...doubts.map(([a, b]) => `- ${link(a)} e ${link(b)}`),
    "",
  ].join("\n");
}

// Only a run that read every Source knows which ones are failing. The Action opens an issue for
// each broken Source and closes the ones whose Source answers again.
if (!only) {
  const failing = await loadFailing(FAILING);
  const next = track(failing, results, new Date(now));
  if (JSON.stringify(next) !== JSON.stringify(failing)) {
    await writeFile(FAILING, `${JSON.stringify(next, null, 2)}\n`);
  }
  const issues = broken(next, results, new Date(now)).map(brokenIssue);
  for (const i of issues) console.log(`! ${i.title}`);
  if (process.env.BROKEN_FILE) await writeFile(process.env.BROKEN_FILE, JSON.stringify(issues));
}

async function loadFailing(path: string): Promise<Failing> {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw err;
  }
}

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
