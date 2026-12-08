import { describe, expect, it } from "vitest";
import type { EventStatus } from "../../collector/model.ts";
import { lastEvent } from "./communities.ts";

const NOW = Date.parse("2026-12-08T12:00:00+01:00");

/** An Event of an Organizer, on a day, from 18:30 to 20:30 Rome time. */
function event(day: string, organizer = "gdg-treviso", status: EventStatus = "listed") {
  return {
    id: `${organizer}-${day}`,
    organizer,
    status,
    start: `${day}T18:30:00+01:00`,
    end: `${day}T20:30:00+01:00`,
  };
}

describe("lastEvent", () => {
  it("is the Organizer's most recent Event already over", () => {
    const last = lastEvent(
      "gdg-treviso",
      [event("2026-10-02"), event("2026-11-12"), event("2026-11-20", "aws-user-group-padova")],
      NOW
    );
    expect(last?.id).toBe("gdg-treviso-2026-11-12");
  });

  it("passes over a Hidden or Cancelled Event, which did not happen", () => {
    const last = lastEvent(
      "gdg-treviso",
      [
        event("2026-10-02"),
        event("2026-11-12", "gdg-treviso", "cancelled"),
        event("2026-11-26", "gdg-treviso", "hidden"),
      ],
      NOW
    );
    expect(last?.id).toBe("gdg-treviso-2026-10-02");
  });
});
