import { describe, expect, it } from "vitest";
import type { SourceResult } from "./collect.ts";
import { broken, brokenIssue, track } from "./health.ts";
import { parseOrganizer } from "./organizers.ts";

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
  - id: gdg
    adapter: gdg
    chapter: 1560
`
);
const [calendario, gdg] = fablab.sources;
const ok = (source = calendario): SourceResult => ({ organizer: fablab, source, events: [] });
const failed = (error = "503", source = calendario): SourceResult => ({
  organizer: fablab,
  source,
  error,
});

const at = (iso: string) => new Date(iso);
const name = "scaligera-fablab/calendario";

describe("track", () => {
  it("remembers when a Source first failed", () => {
    expect(track({}, [failed(), ok(gdg)], at("2026-12-08T10:00:00Z"))).toEqual({
      [name]: "2026-12-08T10:00:00.000Z",
    });
  });

  it("keeps the first failure while the Source keeps failing, so nothing changes to commit", () => {
    const failing = { [name]: "2026-12-08T10:00:00.000Z" };
    expect(track(failing, [failed("timeout")], at("2026-12-08T10:30:00Z"))).toEqual(failing);
  });

  it("forgets a Source as soon as it answers again", () => {
    const failing = { [name]: "2026-12-08T10:00:00.000Z" };
    expect(track(failing, [ok()], at("2026-12-09T12:00:00Z"))).toEqual({});
  });

  it("forgets a Source that is no longer in any Organizer", () => {
    const failing = { "gone/calendario": "2026-12-01T10:00:00.000Z" };
    expect(track(failing, [ok()], at("2026-12-08T10:00:00Z"))).toEqual({});
  });
});

describe("broken", () => {
  const failing = { [name]: "2026-12-08T10:00:00.000Z" };

  it("is not a Source that has failed for less than a day", () => {
    expect(broken(failing, [failed()], at("2026-12-09T09:59:00Z"))).toEqual([]);
  });

  it("is a Source that has failed for a day, with this run's error", () => {
    expect(broken(failing, [failed("timeout")], at("2026-12-09T10:00:00Z"))).toEqual([
      { source: name, since: "2026-12-08T10:00:00.000Z", error: "timeout" },
    ]);
  });

  it("is not a Source that answered this run", () => {
    expect(broken({}, [ok()], at("2026-12-09T10:00:00Z"))).toEqual([]);
  });
});

describe("brokenIssue", () => {
  it("names the Source in the title and shows the error", () => {
    const issue = brokenIssue({
      source: name,
      since: "2026-12-08T10:00:00.000Z",
      error: "HTTP 503",
    });
    expect(issue.title).toBe(`Fonte rotta: ${name}`);
    expect(issue.body).toContain("organizers/scaligera-fablab.yaml");
    expect(issue.body).toContain("HTTP 503");
    expect(issue.body).toContain("8 dicembre 2026");
  });
});
