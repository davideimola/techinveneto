// One Adapter per kind of Source (ADR-0002). Adding a kind is a schema variant in
// organizers.ts and a case here.

import type { RawEvent } from "../model.ts";
import type { SourceConfig } from "../organizers.ts";
import { readGdg } from "./gdg.ts";
import { fetchJson, fetchText } from "./http.ts";
import { fetchIcal, parseIcal } from "./ical.ts";
import { readMeetup } from "./meetup.ts";
import type { Window } from "./window.ts";

export async function readSource(source: SourceConfig, window: Window): Promise<RawEvent[]> {
  switch (source.adapter) {
    case "ical":
      return parseIcal(await fetchIcal(source.url), window);
    case "gdg":
      return readGdg(source, window, fetchJson);
    case "meetup":
      return readMeetup(source.group, window, fetchText);
  }
}
