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

Next.js, TypeScript, Tailwind, shadcn, Biome, Vitest, Drizzle and Postgres: the stack of
tsundoku, kanpai and dono, copied on purpose (ADR-0001). Read their `README.md` and
`src/core/README.md` before inventing a convention they already have. `ical.js` reads Sources,
`ical-generator` writes Calendars.

### Language

The interface is in Italian; code, docs, comments and commits are in English (ADR-0006).

### Where a colour or a font goes

In the brand's token file and nowhere else (`docs/brand/`). A page spends tokens and names no
literal value. Any frontend work goes through the `frontend-design:frontend-design` skill.

### Where configuration goes

In the environment, documented in `.env.example` with no value. The deployment (domain,
cluster, secrets, backups) lives in the `cluster` repository, not here.

## Commits

Conventional Commits, a lowercase imperative subject that says why: `feat: hide an event its
source stops listing, so a bad feed cannot empty the site`. No co-author or attribution lines.
No em dashes anywhere.
