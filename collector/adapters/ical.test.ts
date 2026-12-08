import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseIcal } from "./ical.ts";

// A real answer from Scaligera FabLab's Google Calendar, recorded on 2026-12-08.
const fablab = readFileSync(new URL("../fixtures/scaligera-fablab.ics", import.meta.url), "utf8");

const titlesOn = (events: ReturnType<typeof parseIcal>, day: string) =>
  events.filter((e) => e.start.toISOString().startsWith(day)).map((e) => e.title);

describe("the ical Adapter", () => {
  it("expands a monthly recurrence into one Event per occurrence", () => {
    const events = parseIcal(fablab, {
      from: new Date("2027-01-01T00:00:00Z"),
      to: new Date("2027-02-01T00:00:00Z"),
    });
    // ArduLab is the first Thursday, the Repair Café the second and the fourth.
    expect(titlesOn(events, "2027-01-07")).toEqual([
      "ArduLab - Gruppo informale microcontrollori ed elettronica",
    ]);
    expect(titlesOn(events, "2027-01-14")).toEqual(["Repair Cafè and Maker Space"]);
    expect(titlesOn(events, "2027-01-28")).toEqual(["Repair Cafè and Maker Space"]);
    const repair = events.filter((e) => e.title.startsWith("Repair"));
    expect(new Set(repair.map((e) => e.recurrenceId)).size).toBe(repair.length);
  });

  it("skips the dates an EXDATE removes", () => {
    const events = parseIcal(fablab, {
      from: new Date("2026-01-01T00:00:00Z"),
      to: new Date("2026-01-10T00:00:00Z"),
    });
    // 1 January (ArduLab) and 8 January (Repair Café) are excluded by the feed. The 8th still
    // has a one-off entry of its own, which must survive.
    expect(titlesOn(events, "2026-01-01")).toEqual([]);
    expect(titlesOn(events, "2026-01-08")).not.toContain("Repair Cafè and Maker Space");
    expect(titlesOn(events, "2026-01-08")).toEqual(["free"]);
  });

  it("lets an exception replace its own occurrence and nothing else", () => {
    const events = parseIcal(fablab, {
      from: new Date("2026-12-01T00:00:00Z"),
      to: new Date("2026-12-04T00:00:00Z"),
    });
    // The 3 December ArduLab became a soldering workshop.
    expect(titlesOn(events, "2026-12-03")).toEqual(['WorkShop - "Saldiamo il Natale" - Parte2']);
    const workshop = events.find((e) => e.title.startsWith("WorkShop"));
    expect(workshop?.recurrenceId).toBeDefined();
  });

  it("keeps single Events inside the window, with their place when they have one", () => {
    const events = parseIcal(fablab, {
      from: new Date("2026-12-15T00:00:00Z"),
      to: new Date("2026-12-20T00:00:00Z"),
    });
    const talk = events.find((e) => e.title === "Talk - Intelligenza Artificiale");
    expect(talk?.start.toISOString()).toBe("2026-12-17T19:45:00.000Z");
    expect(talk?.recurrenceId).toBeUndefined();
    expect(talk?.cancelled).toBe(false);
    expect(titlesOn(events, "2026-12-19")).toEqual(["Coderdojo Verona"]);
  });

  it("marks an Event the feed cancels", () => {
    const feed = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "BEGIN:VEVENT",
      "UID:gone@example",
      "DTSTART:20270110T180000Z",
      "DTEND:20270110T200000Z",
      "SUMMARY:Annullato",
      "STATUS:CANCELLED",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const [event] = parseIcal(feed, {
      from: new Date("2027-01-01T00:00:00Z"),
      to: new Date("2027-02-01T00:00:00Z"),
    });
    expect(event.cancelled).toBe(true);
  });
});
