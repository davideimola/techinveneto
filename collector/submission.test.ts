import { describe, expect, it } from "vitest";
import { collect } from "./collect.ts";
import { parseOrganizer } from "./organizers.ts";
import { parseBody, renderBody, romeLocal, toEvent } from "./submission.ts";

// What GitHub's issue form writes, as the template in .github/ISSUE_TEMPLATE/evento.yml.
const fromIssueForm = `### Titolo

Serata Rust per chi scrive Go

### Inizio

2027-01-21 20:30

### Fine

_No response_

### Luogo

311 Verona, Lungadige Galtarossa 21, Verona

### Città

Verona

### Chi lo organizza

Verona Full Stack

### Link all'evento

https://example.com/rust-go

### Temi

- [X] Dev
- [ ] Maker
- [ ] Design
- [ ] Dati e AI
- [ ] Startup
- [ ] Sicurezza

### Descrizione

Due talk e una pizza.

### Calendario pubblico della community, se c'è

_No response_`;

const fablab = parseOrganizer(
  "scaligera-fablab",
  "name: Scaligera FabLab\ncity: verona\ndescription: STEM.\ntopics: [maker]\n"
);

describe("a Submission", () => {
  it("reads the issue form, in Rome's time, two hours long when it has no end", () => {
    const parsed = parseBody(fromIssueForm);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.submission).toMatchObject({
      title: "Serata Rust per chi scrive Go",
      city: "verona",
      organizer: "Verona Full Stack",
      url: "https://example.com/rust-go",
      topics: ["dev"],
      description: "Due talk e una pizza.",
    });
    expect(parsed.submission.start.toISOString()).toBe("2027-01-21T19:30:00.000Z");
    expect(parsed.submission.end.toISOString()).toBe("2027-01-21T21:30:00.000Z");
  });

  it("reads back exactly what the site's form writes", () => {
    const body = renderBody({
      title: "Hackathon dei dati aperti",
      start: "2027-03-14T09:30",
      end: "2027-03-14T18:00",
      place: "Palazzo del Bo, Padova",
      city: "Padova",
      organizer: "Scaligera FabLab",
      url: "https://example.com/hack",
      topics: ["dati", "dev"],
      description: "",
      calendar: "",
    });
    const parsed = parseBody(body);
    expect(parsed.ok && parsed.submission.topics).toEqual(["dev", "dati"]);
    expect(parsed.ok && parsed.submission.start.toISOString()).toBe("2027-03-14T08:30:00.000Z");
  });

  it("says what to fix instead of guessing", () => {
    const broken = fromIssueForm
      .replace("2027-01-21 20:30", "domani sera")
      .replace("https://example.com/rust-go", "chiedere a Marco")
      .replace("### Città\n\nVerona", "### Città\n\nAltro comune del Veneto");
    const parsed = parseBody(broken);
    expect(parsed.ok).toBe(false);
    if (parsed.ok) return;
    expect(parsed.problems.join("\n")).toMatch(/inizio/);
    expect(parsed.problems.join("\n")).toMatch(/link/);
    // "Altro comune" with a Place that names Verona is still Verona.
    expect(parsed.problems.join("\n")).not.toMatch(/città/);
  });

  it("becomes an Event under Segnalazioni, with a known Organizer by its slug", () => {
    const parsed = parseBody(fromIssueForm.replace("Verona Full Stack", "scaligera fablab"));
    if (!parsed.ok) throw new Error("expected a valid body");
    const e = toEvent(parsed.submission, 12, [fablab], new Set());
    expect(e).toMatchObject({
      id: "2027-01-21-serata-rust-per-chi-scrive-go",
      start: "2027-01-21T20:30:00+01:00",
      organizer: "scaligera-fablab",
      sources: [{ source: "segnalazioni/issue", externalId: "#12" }],
    });
    expect(e.organizerName).toBeUndefined();
  });

  it("keeps the name of an Organizer the site does not know", () => {
    const parsed = parseBody(fromIssueForm);
    if (!parsed.ok) throw new Error("expected a valid body");
    const e = toEvent(parsed.submission, 3, [fablab], new Set());
    expect(e).toMatchObject({ organizer: "verona-full-stack", organizerName: "Verona Full Stack" });
  });

  it("merges into the same Event when its Organizer's feed lists it later", () => {
    const parsed = parseBody(fromIssueForm);
    if (!parsed.ok) throw new Error("expected a valid body");
    const submitted = toEvent(parsed.submission, 3, [fablab], new Set());
    const withCalendar = parseOrganizer(
      "verona-full-stack",
      "name: Verona Full Stack\ncity: verona\ndescription: Dev.\ntopics: [dev]\nsources:\n  - id: cal\n    adapter: ical\n    url: https://example.com/vfs.ics\n"
    );
    const outcome = collect(
      [
        {
          organizer: withCalendar,
          source: withCalendar.sources[0],
          events: [
            {
              externalId: "rust@vfs",
              title: "Rust per chi scrive Go",
              start: new Date("2027-01-21T19:30:00Z"),
              end: new Date("2027-01-21T21:30:00Z"),
              url: "https://example.com/rust-go",
              cancelled: false,
            },
          ],
        },
      ],
      [withCalendar, fablab],
      [submitted],
      { from: new Date("2027-01-01T00:00:00Z"), to: new Date("2027-06-01T00:00:00Z") }
    );
    expect(outcome.merged).toBe(1);
    const merged = outcome.changed.find((e) => e.id === submitted.id);
    expect(merged?.title).toBe("Rust per chi scrive Go");
    expect(merged?.sources.map((s) => s.source)).toEqual([
      "verona-full-stack/cal",
      "segnalazioni/issue",
    ]);
  });
});

describe("Rome's wall clock", () => {
  it("knows winter from summer time", () => {
    expect(romeLocal("2027-01-21 20:30")?.toISOString()).toBe("2027-01-21T19:30:00.000Z");
    expect(romeLocal("2027-07-01 20:30")?.toISOString()).toBe("2027-07-01T18:30:00.000Z");
    expect(romeLocal("domani")).toBeUndefined();
  });
});
