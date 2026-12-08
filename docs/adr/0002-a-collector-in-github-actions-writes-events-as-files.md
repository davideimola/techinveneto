# A collector in GitHub Actions writes Events as files

Every **Organizer** is a file, `organizers/<slug>.yaml`: its name, home City, Topics, link,
description, and the **Sources** the collector reads for it. Each Source names its **Adapter**,
the code that knows how to read that kind of place:

- `ical`: a public iCal feed (*Scaligera FabLab's Google Calendar*).
- `gdg`: the public API of gdg.community.dev, by chapter id (*GDG Vicenza* is 1560). It gives the
  venue with its city and coordinates, the event's public link, and its Meetup or Eventbrite
  links when it has them.
- More when an Organizer needs one (Eventbrite, Luma, Meetup), each checked before it is written.

A scheduled **GitHub Action runs the collector every 30 minutes**, and on demand. For each
Source it reads the Events, expands recurrences up to **six months ahead** (an exception replaces
its own occurrence only), resolves City and Organizer (ADR-0003), merges duplicates (ADR-0008),
and writes each Event as a **Markdown file** in `content/events/`: the facts in the front
matter, the description below, readable and editable by hand. It commits only when something
changed, and Vercel rebuilds.

An Event's identity inside a Source is **(Source, external id, recurrence id)**, kept in its
front matter, so running the collector twice changes nothing, and a file once written is never
renamed.

**A collector never deletes.** An Event its Source stops listing becomes **Hidden**: one
malformed or empty answer from Google Calendar would otherwise empty Verona, and an Event that
comes back is Listed again under the same file. A Source that fails keeps its Events as they
were; after a day of failures the collector opens an issue. A cancelled Event in a Source
becomes **Cancelled**, shown as *Annullato*.

A pull request that adds or changes an Organizer runs the collector on it alone, so a broken
feed is seen before it is merged.

## Later

- Announcing new Events on Telegram, for Verona's Events only, from an Action that reads the
  commits, as pisa.dev does for its job offers.
- Telling the Moderator on Telegram too when something needs a decision (the *Possibili
  doppioni* issue, a Source failing for a day), so an issue is not missed.
