import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readMeetup } from "./meetup.ts";

// Real answers from meetup.com for PyData Venice, recorded on 2026-12-08: the group's iCal feed,
// and each Event's page trimmed to its JSON-LD blocks.
const fixture = (name: string) =>
  readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8");

/** Answers like meetup.com, from the fixtures, and records what was asked. */
function fakeMeetup() {
  const asked: string[] = [];
  const get = async (url: string) => {
    asked.push(url);
    if (url === "https://www.meetup.com/pydata-venice/events/ical/")
      return fixture("meetup-pydata-venice.ics");
    const id = /\/pydata-venice\/events\/(\d+)\/$/.exec(url)?.[1];
    if (id) return fixture(`meetup-pydata-venice-event-${id}.html`);
    throw new Error(`unexpected ${url}`);
  };
  return { asked, get };
}

const window = { from: new Date("2026-11-08T00:00:00Z"), to: new Date("2027-06-01T00:00:00Z") };

describe("the meetup Adapter", () => {
  it("puts an online Event Online, which the feed alone cannot tell", async () => {
    const [global] = await readMeetup("pydata-venice", window, fakeMeetup().get);
    expect(global).toMatchObject({ title: "PyData Global 2026", city: "online" });
    expect(global.place).toBeUndefined();
  });

  it("takes the place and the City from the venue, also for an Event both online and in person", async () => {
    const [, ve29] = await readMeetup("pydata-venice", window, fakeMeetup().get);
    expect(ve29).toMatchObject({
      title: "PyDataVE #29 - #DataEngineering & #MLEngineering",
      place: "Anda Venice Hostel, Via Ortigara, 10, 30171 Mestre VE",
      city: "venezia",
      url: "https://www.meetup.com/pydata-venice/events/312820146/",
    });
    expect(ve29.links).toContain("https://www.meetup.com/pydata-venice/events/312820146/");
  });

  it("reads only the feed and the pages of the Events inside the window", async () => {
    const api = fakeMeetup();
    const late = { from: new Date("2026-12-10T00:00:00Z"), to: window.to };
    const events = await readMeetup("pydata-venice", late, api.get);
    expect(events.map((e) => e.externalId)).toHaveLength(1);
    expect(api.asked.some((u) => u.includes("317164825"))).toBe(false);
  });
});
