# Sources are synced on a schedule, and a sync never deletes

Every **Source** is a public iCal URL. A scheduled job reads all of them every 30 minutes, with
`If-None-Match` and `If-Modified-Since` so an unchanged feed costs one empty response.

An Event's identity is **(Source, UID, RECURRENCE-ID)**. A recurring entry is expanded into one
Event per occurrence, up to **six months ahead**, and an exception in the feed replaces its own
occurrence only. A sync upserts on that key, so running it twice changes nothing.

An Event that a Source stops listing becomes **Hidden**, never deleted. A feed that answers
empty or malformed by mistake would otherwise empty the site, and an Event that comes back is
shown again with the same id. A Source that fails is retried on the next run and its Events stay
as they were; after a day of failures the Moderator's screen says so.

`STATUS:CANCELLED` in a Source makes the Event **Cancelled**, shown as *Annullato*, not Hidden.

## Considered

- **Deleting what disappears**: simpler, and one bad response from Google Calendar away from an
  empty Verona.
- **Webhooks or push**: Google Calendar's public feeds have none, and 30 minutes is fresh enough
  for events announced days ahead.
