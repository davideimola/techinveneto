import { describe, expect, it } from "vitest";
import { changeProblems, literalProblems, messageProblems } from "./rules.ts";

describe("the house rules", () => {
  it("wants a Conventional Commit with a lowercase subject and no em dash", () => {
    expect(messageProblems(["feat: read a venue, so online meetups need no correction"])).toEqual(
      []
    );
    expect(messageProblems(["Read a venue"])).toHaveLength(1);
    expect(messageProblems(["feat: Read a venue"])).toHaveLength(1);
    expect(
      messageProblems([`fix: keep the rhythm ${String.fromCharCode(0x2014)} always`])
    ).toHaveLength(1);
  });

  it("refuses a renamed Event and a hand-edited failing-sources.json", () => {
    expect(
      changeProblems([
        { status: "A", path: "content/events/2027/2027-01-01-new.md" },
        { status: "M", path: "content/events/2027/2027-01-02-old.md" },
      ])
    ).toEqual([]);
    expect(
      changeProblems([{ status: "R100", path: "content/events/2027/2027-01-02-old.md" }])
    ).toHaveLength(1);
    expect(changeProblems([{ status: "M", path: "failing-sources.json" }])).toHaveLength(1);
  });

  it("keeps colours in the brand's token file, outside the cascade's exceptions", () => {
    expect(
      literalProblems([
        { path: "src/app/page.tsx", text: '<a href="#add-your-community">x</a>' },
        { path: "src/app/globals.css", text: "color: var(--ink);" },
        {
          path: "src/x.tsx",
          text: 'g.addColorStop(0, "rgba(255,255,255,1)"); // allow-literal: an alpha mask',
        },
      ])
    ).toEqual([]);
    expect(
      literalProblems([{ path: "src/app/globals.css", text: "color: #141e24;" }])
    ).toHaveLength(1);
    expect(literalProblems([{ path: "src/x.tsx", text: 'fill: "rgb(0, 0, 0)"' }])).toHaveLength(1);
  });
});
