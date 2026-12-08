import { describe, expect, it } from "vitest";
import { elsewhere } from "./elsewhere.ts";

const NOW = Date.parse("2026-12-08T12:00:00+01:00");

/** An Event in a City, starting at 18:30 Rome time on a day. */
function event(day: string, city: string, title = `Meetup a ${city}`, organizer = city) {
  return {
    id: `${day}-${city}-${title}`,
    title,
    organizer,
    city,
    start: `${day}T18:30:00+01:00`,
    end: `${day}T20:30:00+01:00`,
    cancelled: false,
  };
}

describe("elsewhere", () => {
  it("puts the Online Events first, then the others by date", () => {
    const entries = elsewhere(
      [
        event("2026-12-10", "verona"),
        event("2026-12-20", "online"),
        event("2026-12-12", "venezia"),
      ],
      NOW
    );
    expect(entries.map((e) => e.city)).toEqual(["online", "verona", "venezia"]);
  });

  it("offers five entries at most, Online ones included", () => {
    const entries = elsewhere(
      [
        event("2026-12-09", "verona"),
        event("2026-12-10", "venezia"),
        event("2026-12-11", "vicenza"),
        event("2026-12-12", "verona", "Talk"),
        event("2026-12-13", "venezia", "Talk"),
        event("2026-12-30", "online"),
      ],
      NOW
    );
    expect(entries.map((e) => e.start.slice(0, 10))).toEqual([
      "2026-12-30",
      "2026-12-09",
      "2026-12-10",
      "2026-12-11",
      "2026-12-12",
    ]);
  });

  it("shows a Series once, at its next date, so it does not fill the five", () => {
    const repair = (day: string) => event(day, "verona", "Repair Café", "scaligera-fablab");
    const entries = elsewhere(
      [
        repair("2026-12-10"),
        repair("2026-12-17"),
        repair("2026-12-24"),
        event("2026-12-20", "venezia"),
      ],
      NOW
    );
    expect(entries.map((e) => e.title)).toEqual(["Repair Café", "Meetup a venezia"]);
    expect(entries[0].series?.more).toBe(2);
  });

  it("leaves out the Events already over, which a page built yesterday still carries", () => {
    const entries = elsewhere([event("2026-12-07", "verona"), event("2026-12-09", "venezia")], NOW);
    expect(entries.map((e) => e.city)).toEqual(["venezia"]);
  });

  it("leaves out a Cancelled Event, which is nowhere to go", () => {
    const cancelled = { ...event("2026-12-09", "verona"), cancelled: true };
    const entries = elsewhere([cancelled, event("2026-12-10", "venezia")], NOW);
    expect(entries.map((e) => e.city)).toEqual(["venezia"]);
  });
});
