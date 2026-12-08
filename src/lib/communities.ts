// What a City page says about one of its communities when it has no date coming: when it last
// met, so a community active a fortnight ago reads differently from one quiet for a year.

import type { EventStatus } from "../../collector/model.ts";

interface Candidate {
  organizer: string;
  status: EventStatus;
  start: string;
  end: string;
}

export function lastEvent<T extends Candidate>(
  organizer: string,
  events: T[],
  now: number
): T | undefined {
  return (
    events
      // A Cancelled or Hidden Event did not happen, so it is not when the community last met.
      .filter((e) => e.organizer === organizer && e.status === "listed" && Date.parse(e.end) < now)
      .sort((a, b) => b.start.localeCompare(a.start))[0]
  );
}
