import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type GdgEvent, gdgToRaw, readGdg } from "./gdg.ts";

// Real answers from gdg.community.dev for GDG Vicenza (chapter 1560), recorded on 2026-12-08
// and trimmed to the fields the Adapter reads.
const fixture = (name: string) =>
  JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8"));

/** Answers like the API, from the fixtures, and records what was asked. */
function fakeApi() {
  const asked: string[] = [];
  const get = async (url: string) => {
    asked.push(url);
    if (url.includes("status=Live")) return fixture("gdg-vicenza-live.json");
    if (url.includes("status=Completed")) return fixture("gdg-vicenza-completed.json");
    const id = /\/api\/event\/(\d+)\//.exec(url)?.[1];
    if (id) return fixture(`gdg-vicenza-event-${id}.json`);
    throw new Error(`unexpected ${url}`);
  };
  return { asked, get };
}

const GDG_VICENZA = { host: "gdg.community.dev", chapter: 1560 } as const;

const window = { from: new Date("2026-11-08T00:00:00Z"), to: new Date("2027-06-01T00:00:00Z") };

describe("the gdg Adapter", () => {
  it("reads upcoming Events and the completed ones still inside the window", async () => {
    const api = fakeApi();
    const events = await readGdg(GDG_VICENZA, window, api.get);
    expect(events.map((e) => e.title)).toEqual([
      "Self-Hosting Open LLMs in Production: What the Tutorials Don't Tell You",
      "Christmas Party",
    ]);
    // 6 November is before the window, so it is neither read in detail nor a reason to page on.
    expect(api.asked.some((u) => u.includes("/event/134351/"))).toBe(false);
    expect(api.asked.some((u) => u.includes("page=2"))).toBe(false);
  });

  it("takes the City from the venue and keeps every public link", async () => {
    const [, party] = await readGdg(GDG_VICENZA, window, fakeApi().get);
    expect(party).toMatchObject({
      externalId: "137448",
      city: "vicenza",
      place: "Spiller | Vicenza, 2 Via Gioacchino Rossini, Vicenza",
      url: "https://gdg.community.dev/events/details/google-gdg-vicenza-presents-christmas-party/",
      cancelled: false,
    });
    expect(party.start.toISOString()).toBe("2026-12-11T18:30:00.000Z");
    expect(party.links).toContain("https://gdg.community.dev/e/mnhtfe/");
    expect(party.description).toContain("Christmas Party - GDG Vicenza");
  });

  it("puts a virtual Event Online and a cancelled one Cancelled", () => {
    const party = fixture("gdg-vicenza-event-137448.json") as GdgEvent;
    const online = gdgToRaw({ ...party, is_virtual_event: true, status: "Canceled" });
    expect(online.city).toBe("online");
    expect(online.cancelled).toBe(true);
  });

  it("reads a chapter on another host of the same platform, such as Startup Grind", async () => {
    // Real answers from startupgrind.com for Startup Grind Veneto (chapter 149), recorded on
    // 2026-12-08 and trimmed the same way.
    const asked: string[] = [];
    const get = async (url: string) => {
      asked.push(url);
      if (url.includes("status=Live")) return fixture("startup-grind-veneto-live.json");
      if (url.includes("status=Completed")) return fixture("startup-grind-veneto-completed.json");
      const id = /\/api\/event\/(\d+)\//.exec(url)?.[1];
      if (id) return fixture(`startup-grind-veneto-event-${id}.json`);
      throw new Error(`unexpected ${url}`);
    };
    const events = await readGdg({ host: "www.startupgrind.com", chapter: 149 }, window, get);
    expect(asked.every((u) => u.startsWith("https://www.startupgrind.com/api/"))).toBe(true);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      externalId: "32101",
      title: "Cybersecurity e Google Gemini",
      city: "treviso",
      place: "Nubeee Srl, Via Luigi Galvani 6/A, Spresiano",
    });
    expect(events[0].links).toContain("https://www.startupgrind.com/e/mpxx6e/");
  });
});
