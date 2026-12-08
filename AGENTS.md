# techinveneto

Tech in Veneto (`techinveneto.it`): the tech events of Veneto in one place, starting from Verona,
filtered by City. Independent from every community it lists.

## Agent skills

### Issue tracker

Issues live as GitHub issues, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical triage roles, used verbatim as label strings. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`. Read
`GLOSSARY.md` before naming anything: every term has the word the code uses, the Italian word
the interface shows, and the words to avoid. If your work contradicts an ADR, say so explicitly
rather than overriding it silently.

## The application

### Stack

A static Next.js site on Vercel, with no server and no database: the repository is the data
(ADR-0001). TypeScript, plain CSS over the brand tokens, Biome, Vitest, three.js for the map. The Collector is
TypeScript run by a GitHub Action (ADR-0002); `ical.js` reads iCal Sources, `ical-generator`
writes Calendars.

### Where data goes

- An Organizer and its Sources: `organizers/<slug>.yaml`.
- An Event: a Markdown file in `content/events/`, written by the Collector or by hand, never
  renamed once written.
- A hand decision about an Event: `corrections.yaml` (ADR-0008).
- Which Sources are failing, and since when: `failing-sources.json`, written by the Collector
  only, never by hand.
- A community not listed yet, and why: `docs/communities.md`. Read it before searching for new
  communities or choosing the next Adapter.

### Where an Adapter goes

One file per kind of Source, never per Organizer. Check the platform's real responses before
writing one, and keep a recorded response as its test fixture.

### Language

The interface is in Italian; code, docs, comments and commits are in English (ADR-0006).

### Where a colour or a font goes

In the brand's token file and nowhere else (`docs/brand/tokens.css`, imported by
`src/app/globals.css`). A page spends tokens and names no literal value; the 3D map reads the
same variables from the document at run time. The only literals elsewhere are the ones outside
the cascade: the favicon (`src/app/icon.svg`) and the theme colour in `src/app/layout.tsx`.
The social images read `tokens.css` at build (`src/lib/og/image.tsx`).

### Where a page goes

`src/app/`, generated at build from `content/events/` and `organizers/` through `src/lib/content.ts`.
Every page is static: a new one with a dynamic segment lists its params in
`generateStaticParams` and sets `dynamicParams = false`. Any frontend work goes through the `frontend-design:frontend-design` skill.

### Where configuration goes

In the environment, documented in `.env.example` with no value: Vercel's project settings for
the site, the repository's Actions secrets for the Collector.

## Commits

Conventional Commits, a lowercase imperative subject that says why: `feat: hide an event its
source stops listing, so a bad feed cannot empty the site`. No co-author or attribution lines.
No em dashes anywhere.
