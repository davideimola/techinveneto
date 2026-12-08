import { describe, expect, it } from "vitest";
import { collect, type SourceResult } from "./collect.ts";
import { type Corrections, NO_CORRECTIONS, parseCorrections } from "./corrections.ts";
import { compare, titleOverlap } from "./duplicates.ts";
import type { RawEvent, StoredEvent } from "./model.ts";
import { type Organizer, parseOrganizer } from "./organizers.ts";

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
`
);
const gdg = parseOrganizer(
  "gdg-vicenza",
  `
name: GDG Vicenza
city: vicenza
description: GDG.
topics: [dev]
sources:
  - id: community
    adapter: gdg
    chapter: 1560
`
);
const organizers: Organizer[] = [fablab, gdg];
const window = {
  from: new Date("2026-12-01T00:00:00Z"),
  to: new Date("2027-06-01T00:00:00Z"),
  now: new Date("2026-12-08T12:00:00Z"),
};

const PARTY_URL =
  "https://gdg.community.dev/events/details/google-gdg-vicenza-presents-christmas-party/";

const gdgParty = (over: Partial<RawEvent> = {}): RawEvent => ({
  externalId: "137448",
  title: "Christmas Party",
  start: new Date("2026-12-11T18:30:00Z"),
  end: new Date("2026-12-11T22:30:00Z"),
  place: "Spiller, Via Rossini 2, Vicenza",
  city: "vicenza",
  url: PARTY_URL,
  links: [PARTY_URL],
  description: "La festa di fine anno del GDG.",
  cancelled: false,
  ...over,
});
const fablabCopy = (over: Partial<RawEvent> = {}): RawEvent => ({
  externalId: "copy@google",
  title: "GDG Vicenza - Christmas Party",
  start: new Date("2026-12-11T18:30:00Z"),
  end: new Date("2026-12-11T22:00:00Z"),
  place: "Vicenza",
  description: `Festa del GDG, iscrizioni su ${PARTY_URL}`,
  cancelled: false,
  ...over,
});

const fromFablab = (events: RawEvent[]): SourceResult => ({
  organizer: fablab,
  source: fablab.sources[0],
  events,
});
const fromGdg = (events: RawEvent[]): SourceResult => ({
  organizer: gdg,
  source: gdg.sources[0],
  events,
});

function run(stored: StoredEvent[], results: SourceResult[], c: Corrections = NO_CORRECTIONS) {
  const outcome = collect(results, organizers, stored, window, c);
  const byId = new Map(stored.map((e) => [e.id, e]));
  for (const e of outcome.changed) byId.set(e.id, e);
  return { outcome, stored: [...byId.values()].sort((a, b) => a.id.localeCompare(b.id)) };
}
const visible = (events: StoredEvent[]) => events.filter((e) => e.status !== "hidden");

describe("duplicates", () => {
  it("merges a republished copy that links the original, described by the original", () => {
    const { outcome, stored } = run([], [fromFablab([fablabCopy()]), fromGdg([gdgParty()])]);
    expect(outcome.merged).toBe(1);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      id: "2026-12-11-christmas-party",
      title: "Christmas Party",
      organizer: "gdg-vicenza",
      city: "vicenza",
      sources: [
        { source: "gdg-vicenza/community", externalId: "137448" },
        { source: "scaligera-fablab/calendario", externalId: "copy@google" },
      ],
    });
  });

  it("merges on day, hour, City and a similar title when there is no shared link", () => {
    const copy = fablabCopy({ description: "Festa del GDG." });
    const { stored } = run([], [fromFablab([copy]), fromGdg([gdgParty()])]);
    expect(stored).toHaveLength(1);
  });

  it("does not merge two different Events at the same time in the same City", () => {
    const other = fablabCopy({ title: "Repair Café", description: "" });
    const { stored } = run([], [fromFablab([other]), fromGdg([gdgParty()])]);
    expect(stored).toHaveLength(2);
  });

  it("keeps the copy's file when the original arrives later, hidden and pointing at it", () => {
    const first = run([], [fromFablab([fablabCopy()]), fromGdg([])]);
    expect(first.stored.map((e) => e.id)).toEqual(["2026-12-11-gdg-vicenza-christmas-party"]);

    const second = run(first.stored, [fromFablab([fablabCopy()]), fromGdg([gdgParty()])]);
    const copy = second.stored.find((e) => e.id === "2026-12-11-gdg-vicenza-christmas-party");
    // The copy came first, so its id stays; the original only describes it.
    expect(copy).toMatchObject({
      title: "Christmas Party",
      organizer: "gdg-vicenza",
      status: "listed",
    });
    expect(visible(second.stored)).toHaveLength(1);

    const third = run(second.stored, [fromFablab([fablabCopy()]), fromGdg([gdgParty()])]);
    expect(third.outcome.changed).toEqual([]);
  });

  it("hides the Event when the original stops listing it, even if a copy still does", () => {
    const first = run([], [fromFablab([fablabCopy()]), fromGdg([gdgParty()])]);
    const gone = run(first.stored, [fromFablab([fablabCopy()]), fromGdg([])]);
    expect(visible(gone.stored)).toEqual([]);
  });

  it("takes the original's cancellation over a copy that still lists the Event", () => {
    const { stored } = run(
      [],
      [fromFablab([fablabCopy()]), fromGdg([gdgParty({ cancelled: true })])]
    );
    expect(stored[0].status).toBe("cancelled");
  });

  it("asks about a pair that only looks alike, and stops asking once it is settled", () => {
    const maybe = fablabCopy({ title: "Party di Natale", description: "" });
    const first = run(
      [],
      [fromFablab([maybe]), fromGdg([gdgParty({ title: "Christmas Party tech community" })])]
    );
    expect(first.stored).toHaveLength(2);
    const second = run(first.stored, [
      fromFablab([maybe]),
      fromGdg([gdgParty({ title: "Christmas Party tech community" })]),
    ]);
    expect(second.outcome.doubts).toHaveLength(1);

    const [a, b] = second.outcome.doubts[0];
    const different = parseCorrections(`different:\n  - [${a}, ${b}]\n`);
    const settled = run(
      second.stored,
      [fromFablab([maybe]), fromGdg([gdgParty({ title: "Christmas Party tech community" })])],
      different
    );
    expect(settled.outcome.doubts).toEqual([]);
    expect(visible(settled.stored)).toHaveLength(2);
  });

  it("merges a pair the Moderator says is the same, however unlike it looks", () => {
    const unlike = fablabCopy({ title: "Serata speciale", description: "" });
    const first = run([], [fromFablab([unlike]), fromGdg([gdgParty()])]);
    const [x, y] = first.stored.map((e) => e.id);
    const same = parseCorrections(`same:\n  - [${x}, ${y}]\n`);
    const merged = run(first.stored, [fromFablab([unlike]), fromGdg([gdgParty()])], same);
    expect(visible(merged.stored)).toHaveLength(1);
    expect(visible(merged.stored)[0].title).toBe("Christmas Party");
  });
});

describe("corrections", () => {
  it("apply after the Sources, on every run", () => {
    const first = run([], [fromGdg([gdgParty()])]);
    const fix = parseCorrections(`
events:
  2026-12-11-christmas-party:
    title: Christmas Party 2026
    city: verona
`);
    const fixed = run(first.stored, [fromGdg([gdgParty()])], fix);
    expect(fixed.stored[0]).toMatchObject({ title: "Christmas Party 2026", city: "verona" });
    const again = run(fixed.stored, [fromGdg([gdgParty()])], fix);
    expect(again.outcome.changed).toEqual([]);
  });

  it("can hide an Event its Source still lists", () => {
    const first = run([], [fromGdg([gdgParty()])]);
    const hide = parseCorrections("events:\n  2026-12-11-christmas-party:\n    hidden: true\n");
    expect(run(first.stored, [fromGdg([gdgParty()])], hide).stored[0].status).toBe("hidden");
  });

  it("refuses a City the site does not know", () => {
    expect(() => parseCorrections("events:\n  x:\n    city: milano\n")).toThrow(/City/);
  });
});

describe("comparing two Events", () => {
  it("measures titles by the shorter one, ignoring the words every title has", () => {
    expect(titleOverlap("Talk - Game Dev Arena", "Game Dev Arena: come nasce un videogioco")).toBe(
      1
    );
    expect(titleOverlap("Repair Café", "Christmas Party")).toBe(0);
  });

  it("does not match the same title on another day", () => {
    const base = { title: "Christmas Party", city: "vicenza", links: [] };
    expect(
      compare(
        { ...base, start: "2026-12-11T19:30:00+01:00" },
        { ...base, start: "2026-12-12T19:30:00+01:00" }
      )
    ).toBe("different");
  });
});
