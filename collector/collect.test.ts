import { describe, expect, it } from "vitest";
import { cityFromPlace } from "./cities.ts";
import { collect, type SourceResult } from "./collect.ts";
import type { RawEvent, StoredEvent } from "./model.ts";
import { type Organizer, parseOrganizer } from "./organizers.ts";
import { parseEvent, serializeEvent } from "./store.ts";

const fablab = parseOrganizer(
  "scaligera-fablab",
  `
name: Scaligera FabLab
city: verona
description: STEM a Verona.
topics: [maker]
sources:
  - id: calendario
    adapter: ical
    url: https://example.com/fablab.ics
    republishes: true
    rules:
      - title: "^coderdojo"
        organizer: coderdojo-verona
`
);
const coderdojo = parseOrganizer(
  "coderdojo-verona",
  `
name: CoderDojo Verona
city: verona
description: Programmazione per ragazzi.
topics: [dev]
`
);
const organizers: Organizer[] = [fablab, coderdojo];
const source = fablab.sources[0];
const window = {
  from: new Date("2026-12-01T00:00:00Z"),
  to: new Date("2027-06-01T00:00:00Z"),
  now: new Date("2026-12-08T12:00:00Z"),
};

const raw = (over: Partial<RawEvent> = {}): RawEvent => ({
  externalId: "talk@google",
  title: "Talk - Intelligenza Artificiale",
  start: new Date("2026-12-17T19:45:00Z"),
  end: new Date("2026-12-17T21:45:00Z"),
  cancelled: false,
  ...over,
});
const ok = (events: RawEvent[]): SourceResult => ({ organizer: fablab, source, events });
const failed: SourceResult = { organizer: fablab, source, error: "503" };

/** Runs the Collector twice in a row, as the schedule does, feeding the first run's output in. */
function run(existing: StoredEvent[], result: SourceResult) {
  const outcome = collect([result], organizers, existing, window);
  const byId = new Map(existing.map((e) => [e.id, e]));
  for (const e of outcome.changed) byId.set(e.id, e);
  return { outcome, stored: [...byId.values()] };
}

describe("the Collector", () => {
  it("writes a new Event with a readable id, the Rome time and the Organizer's defaults", () => {
    const { outcome, stored } = run([], ok([raw()]));
    expect(outcome.created).toBe(1);
    expect(stored[0]).toMatchObject({
      id: "2026-12-17-talk-intelligenza-artificiale",
      start: "2026-12-17T20:45:00+01:00",
      city: "verona",
      organizer: "scaligera-fablab",
      topics: ["maker"],
      status: "listed",
      sources: [{ source: "scaligera-fablab/calendario", externalId: "talk@google" }],
    });
  });

  it("changes nothing when run again on the same answer", () => {
    const first = run([], ok([raw()]));
    const second = run(first.stored, ok([raw()]));
    expect(second.outcome.changed).toEqual([]);
  });

  it("updates an Event in place when its Source changes it, keeping its id", () => {
    const first = run([], ok([raw()]));
    const second = run(first.stored, ok([raw({ title: "Talk - Come pensa un'AI" })]));
    expect(second.outcome.updated).toBe(1);
    expect(second.stored[0].id).toBe("2026-12-17-talk-intelligenza-artificiale");
    expect(second.stored[0].title).toBe("Talk - Come pensa un'AI");
  });

  it("hides an Event its Source stops listing, and lists it again when it comes back", () => {
    const first = run([], ok([raw()]));
    const gone = run(first.stored, ok([]));
    expect(gone.outcome.hidden).toBe(1);
    expect(gone.stored[0].status).toBe("hidden");
    const back = run(gone.stored, ok([raw()]));
    expect(back.stored[0].status).toBe("listed");
  });

  it("keeps an Event that has already happened when its Source stops listing it", () => {
    const past = raw({
      start: new Date("2026-12-03T19:00:00Z"),
      end: new Date("2026-12-03T21:00:00Z"),
    });
    const first = run([], ok([past]));
    const after = run(first.stored, ok([]));
    expect(after.outcome.hidden).toBe(0);
    expect(after.stored[0].status).toBe("listed");
  });

  it("leaves a failed Source's Events exactly as they were", () => {
    const first = run([], ok([raw()]));
    const down = run(first.stored, failed);
    expect(down.outcome.changed).toEqual([]);
  });

  it("does not hide an Event outside the window it asked about", () => {
    const old = run(
      [],
      ok([raw({ start: new Date("2026-10-01T18:00:00Z"), end: new Date("2026-10-01T20:00:00Z") })])
    );
    const later = run(old.stored, ok([]));
    expect(later.outcome.hidden).toBe(0);
  });

  it("marks a cancelled Event as Cancelled, not Hidden", () => {
    const { stored } = run([], ok([raw({ cancelled: true })]));
    expect(stored[0].status).toBe("cancelled");
  });

  it("gives a republished Event to the Organizer a rule names, with its defaults", () => {
    const { stored } = run([], ok([raw({ externalId: "dojo@google", title: "Coderdojo Verona" })]));
    expect(stored[0]).toMatchObject({
      organizer: "coderdojo-verona",
      topics: ["dev"],
      city: "verona",
    });
  });

  it("gives two Events on the same day and title different ids", () => {
    const { stored } = run([], ok([raw(), raw({ externalId: "other@google" })]));
    expect(stored.map((e) => e.id).sort()).toEqual([
      "2026-12-17-talk-intelligenza-artificiale",
      "2026-12-17-talk-intelligenza-artificiale-2",
    ]);
  });

  it("takes the City from the Place before the Organizer's", () => {
    const { stored } = run([], ok([raw({ place: "Spiller, Via Rossini 2, Vicenza" })]));
    expect(stored[0].city).toBe("vicenza");
    expect(stored[0].town).toBeUndefined();
  });

  it("keeps the town of a Place outside the capital", () => {
    const { stored } = run([], ok([raw({ place: "Via Roma 1, San Giovanni Lupatoto" })]));
    expect(stored[0]).toMatchObject({ city: "verona", town: "San Giovanni Lupatoto" });
  });
});

describe("a Place", () => {
  it("names a City, and an online link means Online", () => {
    expect(cityFromPlace("311 Verona, Lungadige Galtarossa, 21, 37133 Verona VR")).toEqual({
      city: "verona",
    });
    expect(cityFromPlace("https://meet.google.com/abc-defg-hij")).toEqual({ city: "online" });
    expect(cityFromPlace("Aula Magna")).toBeUndefined();
    expect(cityFromPlace(undefined)).toBeUndefined();
  });

  it("files a town under its province and keeps its name", () => {
    expect(cityFromPlace("Megahub, Via Murialdo 6, 36016 Thiene VI")).toEqual({
      city: "vicenza",
      town: "Thiene",
    });
    expect(cityFromPlace("H-FARM Campus, Roncade")).toEqual({ city: "treviso", town: "Roncade" });
  });

  it("takes the town an address ends with, not one in a street name", () => {
    expect(cityFromPlace("Via Verona 3, Thiene")).toEqual({ city: "vicenza", town: "Thiene" });
    expect(cityFromPlace("Via Padova 10, 37136 Verona")).toEqual({ city: "verona" });
  });

  it("counts a name that is also a word only where the address ends", () => {
    expect(cityFromPlace("Sala Nove, Via Roma 1, Padova")).toEqual({ city: "padova" });
    expect(cityFromPlace("Biblioteca civica, Via Roma 1, Nove")).toEqual({
      city: "vicenza",
      town: "Nove",
    });
  });
});

describe("an Event file", () => {
  it("reads back exactly what was written", () => {
    const { stored } = run(
      [],
      ok([raw({ description: "Due ore su come pensa un'AI.\n\n[Iscriviti](https://example.com)" })])
    );
    const text = serializeEvent(stored[0]);
    expect(parseEvent(text)).toEqual(stored[0]);
    expect(serializeEvent(parseEvent(text))).toBe(text);
  });
});
