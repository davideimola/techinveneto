import { describe, expect, it } from "vitest";
import { collapseSeries, otherDates, rhythm } from "./series.ts";

/** An Event as the agenda sees it, starting at 18:30 Rome time on a day. */
function event(day: string, title = "Repair Cafè and Maker Space", organizer = "scaligera-fablab") {
  return {
    id: `${day}-${title}`,
    title,
    organizer,
    start: `${day}T18:30:00+01:00`,
    end: `${day}T20:30:00+01:00`,
    cancelled: false,
  };
}

describe("collapseSeries", () => {
  it("shows a Series once, at its next date", () => {
    const entries = collapseSeries([event("2026-12-10"), event("2026-12-24"), event("2027-01-14")]);
    expect(entries.map((e) => e.id)).toEqual(["2026-12-10-Repair Cafè and Maker Space"]);
    expect(entries[0].series).toEqual({ more: 2, rhythm: undefined });
  });

  it("gives a Series its rhythm", () => {
    const entries = collapseSeries([
      event("2026-12-10"),
      event("2026-12-24"),
      event("2027-01-14"),
      event("2027-01-28"),
    ]);
    expect(entries[0].series).toEqual({ more: 3, rhythm: "ogni 2° e 4° giovedì" });
  });

  it("leaves two dates of the same title as they are", () => {
    const entries = collapseSeries([event("2026-12-10"), event("2026-12-24")]);
    expect(entries).toHaveLength(2);
    expect(entries.every((e) => !e.series)).toBe(true);
  });

  it("joins titles that differ only in case, accents and punctuation", () => {
    const entries = collapseSeries([
      event("2026-12-10", "Repair Cafè and Maker Space"),
      event("2026-12-24", "Repair Cafe - and Maker Space"),
      event("2027-01-14", "repair café and maker space"),
    ]);
    expect(entries).toHaveLength(1);
  });

  it("keeps the same title of two Organizers apart", () => {
    const entries = collapseSeries([
      event("2026-12-10", "Talk"),
      event("2026-12-17", "Talk", "verona-devs"),
      event("2027-01-14", "Talk"),
    ]);
    expect(entries).toHaveLength(3);
  });

  it("shows a Cancelled date on its own, and does not count it", () => {
    const cancelled = { ...event("2026-12-10"), cancelled: true };
    expect(collapseSeries([cancelled, event("2026-12-24"), event("2027-01-14")])).toHaveLength(3);

    const entries = collapseSeries([
      cancelled,
      event("2026-12-24"),
      event("2027-01-14"),
      event("2027-01-28"),
    ]);
    expect(entries.map((e) => [e.start.slice(0, 10), e.cancelled, e.series?.more])).toEqual([
      ["2026-12-10", true, undefined],
      ["2026-12-24", false, 2],
    ]);
  });
});

describe("rhythm", () => {
  const at = (...days: string[]) => days.map((d) => `${d}T18:30:00+01:00`);

  it("says the weekday of a weekly Series", () => {
    expect(rhythm(at("2026-12-03", "2026-12-10", "2026-12-17"))).toBe("ogni giovedì");
  });

  it("says the ordinals of a Series on given weeks of the month", () => {
    expect(rhythm(at("2026-12-10", "2026-12-24", "2027-01-14", "2027-01-28"))).toBe(
      "ogni 2° e 4° giovedì"
    );
  });

  it("says one ordinal in words", () => {
    expect(rhythm(at("2027-01-07", "2027-02-04", "2027-03-04"))).toBe("ogni primo giovedì");
  });

  it("speaks of Sunday in the feminine", () => {
    expect(rhythm(at("2027-01-03", "2027-02-07", "2027-03-07"))).toBe("ogni prima domenica");
  });

  it("says the last weekday of the month when a date falls on a fifth week", () => {
    expect(rhythm(at("2026-12-25", "2027-01-29", "2027-02-26"))).toBe("ogni ultimo venerdì");
  });

  it("says nothing when a date is skipped", () => {
    expect(rhythm(at("2026-12-10", "2027-01-14", "2027-01-28"))).toBeUndefined();
    expect(rhythm(at("2026-12-03", "2026-12-10", "2026-12-24"))).toBeUndefined();
  });

  it("says nothing for dates with no shape", () => {
    expect(rhythm(at("2026-11-21", "2026-12-05", "2026-12-19", "2027-01-16"))).toBeUndefined();
    expect(rhythm(at("2026-12-10", "2026-12-11", "2026-12-17"))).toBeUndefined();
  });
});

describe("otherDates", () => {
  const series = [event("2026-12-10"), event("2026-12-24"), event("2027-01-14")];

  it("lists the other dates of an Event's Series, in order", () => {
    const shown = [event("2026-12-11", "Christmas party"), ...series.toReversed()];
    expect(otherDates(series[1], shown).map((e) => e.start.slice(0, 10))).toEqual([
      "2026-12-10",
      "2027-01-14",
    ]);
  });

  it("lists nothing for an Event in no Series", () => {
    expect(otherDates(event("2026-12-11", "Christmas party"), series)).toEqual([]);
    expect(otherDates(series[0], series.slice(0, 2))).toEqual([]);
  });

  it("lists nothing for a Cancelled date, which is in no Series", () => {
    const cancelled = { ...event("2027-01-28"), cancelled: true };
    expect(otherDates(cancelled, [...series, cancelled])).toEqual([]);
  });
});
