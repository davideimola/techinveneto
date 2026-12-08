# A collector in GitHub Actions writes Events as files

Every **Organizer** is a file, `organizers/<slug>.yaml`: its name, home City, Topics, link,
description, and the **Sources** the collector reads for it. Each Source names its **Adapter**,
the code that knows how to read that kind of place. There is **one Adapter per kind of Source**,
never one per Organizer, and each is written against the platform's real responses, one of
them kept as its test fixture. The kinds that exist are the variants of the `Source` schema in
`collector/organizers.ts`, each with its file in `collector/adapters/`.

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
