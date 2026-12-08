# An independent public site, on the siblings' stack

Tech in Veneto is a **public site in its own repository**, with its own name, its own domain
(`techinveneto.it`, with `techinveneto.dev` redirecting to it) and its own brand. It belongs to
none of the communities it lists: not Verona Devs, not GDG Verona, not the owner's personal site.
An aggregator that looks like one community's page is an aggregator the others do not want to
appear on.

Independent does not mean anonymous: the footer of every page says that **Davide Imola runs
the site**, with a link to davideimola.dev, next to the line that it belongs to none of the
communities it lists. A visitor who wants to correct an Event or add a calendar knows who to
ask, and an aggregator with a name behind it is one communities can trust with their events.
The site still carries its own brand, not the owner's.

It runs on the owner's cluster and copies the stack of tsundoku, kanpai and dono on purpose:
Next.js, TypeScript, Tailwind, shadcn, Biome, Vitest, Drizzle for the migrations and Postgres,
with the Moderator's screens gated by Google restricted to one address. A fix found in one of
them applies to the others by the same diff.

The two additions are for iCal: `ical.js` to read Sources, because it expands recurrences and
their exceptions correctly, and `ical-generator` to write Calendars.

The alternatives were a static site rebuilt on a schedule, and a page on davideimola.dev. A
static site cannot take Submissions or hold a moderation queue without a second service. The
personal site would break the independence above.

## Consequences

- **Another app to keep**: image, secrets, backups, dependency updates. Copying the siblings'
  shape keeps the cost low.
- **The repository can be public.** Nothing in it is private; the deployment lives in the
  cluster repository.
- **Public pages are cached**, not rendered per request: an Event changes at most once per sync.
