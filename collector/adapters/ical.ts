// The `ical` Adapter: a public iCal feed (ADR-0002).
//
// Recurring entries are expanded into one occurrence each inside the window, with their
// exceptions (RECURRENCE-ID) replacing their own occurrence and EXDATEs skipped. ical.js does
// the calendar arithmetic; this file only chooses what to keep.

import ICAL from "ical.js";
import type { RawEvent } from "../model.ts";
import { htmlToText } from "../text.ts";

export interface Window {
  from: Date;
  to: Date;
}

/** Fetches a feed, trying three times: a network blip must not cost a whole run. */
export async function fetchIcal(url: string, attempts = 3): Promise<string> {
  let last: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": "techinveneto-collector" },
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) throw new Error(`answered ${res.status}`);
      const text = await res.text();
      // An empty or broken answer is a failure, not an empty calendar (ADR-0002).
      if (!text.includes("BEGIN:VCALENDAR")) throw new Error("did not answer with a calendar");
      return text;
    } catch (err) {
      last = err;
      if (attempt < attempts) await new Promise((r) => setTimeout(r, 2_000 * attempt));
    }
  }
  throw new Error(`${url}: ${last instanceof Error ? last.message : String(last)}`);
}

export function parseIcal(text: string, window: Window): RawEvent[] {
  const calendar = new ICAL.Component(ICAL.parse(text));
  for (const tz of calendar.getAllSubcomponents("vtimezone")) {
    ICAL.TimezoneService.register(tz);
  }

  const masters = new Map<string, ICAL.Event>();
  const exceptions: ICAL.Event[] = [];
  for (const component of calendar.getAllSubcomponents("vevent")) {
    const event = new ICAL.Event(component);
    if (event.isRecurrenceException()) exceptions.push(event);
    else masters.set(event.uid, event);
  }
  for (const exception of exceptions) masters.get(exception.uid)?.relateException(exception);

  const from = ICAL.Time.fromJSDate(window.from, true);
  const to = ICAL.Time.fromJSDate(window.to, true);
  const out: RawEvent[] = [];

  for (const master of masters.values()) {
    if (!master.isRecurring()) {
      if (inside(master.startDate, from, to))
        out.push(toRaw(master, master.startDate, master.endDate));
      continue;
    }
    const it = master.iterator();
    for (let next = it.next(); next && next.compare(to) < 0; next = it.next()) {
      if (next.compare(from) < 0) continue;
      const details = master.getOccurrenceDetails(next);
      out.push(
        toRaw(details.item, details.startDate, details.endDate, details.recurrenceId.toJSDate())
      );
    }
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime());
}

function inside(t: ICAL.Time, from: ICAL.Time, to: ICAL.Time): boolean {
  return t.compare(from) >= 0 && t.compare(to) < 0;
}

function toRaw(item: ICAL.Event, start: ICAL.Time, end: ICAL.Time, recurrence?: Date): RawEvent {
  const status = String(item.component.getFirstPropertyValue("status") ?? "").toUpperCase();
  const url = item.component.getFirstPropertyValue("url");
  return {
    externalId: item.uid,
    recurrenceId: recurrence?.toISOString(),
    title: item.summary.trim(),
    start: start.toJSDate(),
    end: end.toJSDate(),
    place: item.location?.trim() || undefined,
    url: typeof url === "string" && url ? url : undefined,
    description: item.description ? htmlToText(item.description) : undefined,
    cancelled: status === "CANCELLED",
  };
}
