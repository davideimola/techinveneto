// Which Sources are failing, and since when (ADR-0002). A Source that fails keeps its Events as
// they were; after a day of failures the Moderator gets an issue for it.
//
// The state is the first failure time of every failing Source, and nothing else: it changes
// only when a Source starts failing or answers again, so the Collector commits it only then.

import { type SourceResult, sourceName } from "./collect.ts";

const DAY = 24 * 60 * 60 * 1000;

/** Source name to the ISO time of its first failure in the current streak. */
export type Failing = Record<string, string>;

export interface Broken {
  source: string;
  since: string;
  /** What the Source answered on this run. */
  error: string;
}

/** The state after this run. It must see every Source, so `--only` runs do not call it. */
export function track(failing: Failing, results: SourceResult[], now: Date): Failing {
  const next: Failing = {};
  for (const r of results) {
    if (!("error" in r)) continue;
    const name = sourceName(r.organizer, r.source);
    next[name] = failing[name] ?? now.toISOString();
  }
  return Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b)));
}

/** The Sources that failed this run and have been failing for a day or more. */
export function broken(failing: Failing, results: SourceResult[], now: Date): Broken[] {
  const out: Broken[] = [];
  for (const r of results) {
    if (!("error" in r)) continue;
    const source = sourceName(r.organizer, r.source);
    const since = failing[source];
    if (since && now.getTime() - Date.parse(since) >= DAY) {
      out.push({ source, since, error: r.error });
    }
  }
  return out.sort((a, b) => a.source.localeCompare(b.source));
}

/** The issue the Action opens for a broken Source; its title is how it finds it again. */
export function brokenIssue(b: Broken): { title: string; body: string } {
  const organizer = b.source.split("/")[0];
  const since = new Intl.DateTimeFormat("it-IT", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Europe/Rome",
  }).format(new Date(b.since));
  return {
    title: `Fonte rotta: ${b.source}`,
    body: [
      `Il Collector non riesce a leggere la fonte \`${b.source}\` dal ${since}.`,
      "I suoi eventi restano come erano, ma non si aggiornano.",
      "",
      "Ultimo errore:",
      "",
      "```",
      b.error,
      "```",
      "",
      `Controlla la fonte in [\`organizers/${organizer}.yaml\`](https://github.com/davideimola/techinveneto/blob/main/organizers/${organizer}.yaml).`,
      "Questa issue si chiude da sola quando la fonte risponde di nuovo.",
      "",
    ].join("\n"),
  };
}
