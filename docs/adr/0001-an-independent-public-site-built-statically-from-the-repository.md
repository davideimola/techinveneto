# An independent public site, built statically from the repository

Tech in Veneto is a **public site in its own repository**, with its own name, its own domain
(`techinveneto.it`, with `techinveneto.dev` redirecting to it) and its own brand. It belongs to
none of the communities it lists: not Verona Devs, not the GDG chapters, not the owner's personal
site. An aggregator that looks like one community's page is an aggregator the others do not want
to appear on.

Independent does not mean anonymous: the footer of every page says that **Davide Imola runs
the site**, with a link to davideimola.dev, next to the line that it belongs to none of the
communities it lists. A visitor who wants to correct an Event or add a calendar knows who to
ask, and an aggregator with a name behind it is one communities can trust with their events.
The site still carries its own brand, not the owner's.

**There is no server and no database.** The repository is the data: Organizers and their Sources
are files, Events are Markdown files, corrections are a file (ADR-0002, ADR-0008). GitHub
Actions collect, GitHub issues carry Submissions (ADR-0004), and Vercel builds a static site on
every commit to `main`, as it already does for davideimola.dev.

The stack is Next.js with static generation, TypeScript, plain CSS that spends the brand's
tokens (the prototype was already CSS, and Tailwind would restate the tokens a second time),
Biome and Vitest. The
collector is TypeScript in the same repository, run by an Action. `ical.js` reads iCal Sources,
because it expands recurrences and their exceptions correctly, and `ical-generator` writes the
Calendars. The map is three.js on the client.

The alternatives were the stack of tsundoku, kanpai and dono (Next.js with Postgres on the
owner's cluster), and a CMS. Both are a server and a database to keep for data that changes a
few times a day and that is better public and versioned anyway.

## Consequences

- **The only dynamic piece is one Vercel function**, behind the *Segnala un evento* form, that
  opens a GitHub issue.
- **Every change is a commit**, so every Event has a history and a diff, and the data is a public
  dataset.
- **Freshness is the collector's schedule** plus a build: about half an hour, which is enough for
  events announced days ahead.
- **Vercel's Hobby plan** is for non-commercial use, which this is.
