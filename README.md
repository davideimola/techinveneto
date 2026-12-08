# Tech in Veneto

The tech events of Veneto in one place, starting from Verona: meetups, maker evenings, talks,
hackathons. Filter by City, subscribe to a Calendar, propose an Event.

Events come from the public calendars and platforms of the communities that run them, plus the
ones people propose. The site belongs to none of those communities; Davide Imola runs it.

- `GLOSSARY.md`: the words, in code and in the interface.
- `docs/adr/`: the decisions so far.
- `docs/brand/`: the identity. `prototypes/hero.html` is the hero it was tried on.

## Add your community

Open a pull request with a file in `organizers/`, like `organizers/scaligera-fablab.yaml`: name,
City, a one-line description, Topics, a link, and the public calendar the site should read. The
check on the pull request reads that calendar, so you see straight away whether it works.

## The Collector

A GitHub Action reads every Organizer's Sources every 30 minutes and commits the Events that
changed as Markdown files in `content/events/` (ADR-0002).

```
mise install                          # Node 22 and pnpm
pnpm install
pnpm collect                          # read every Source, write content/events/
pnpm collect --only scaligera-fablab  # one Organizer, as a pull request does
pnpm test                             # Vitest; Adapters are tested on recorded answers
pnpm typecheck && pnpm lint
```

Node 22 runs the Collector's TypeScript directly; there is no build step.

## The site

A static Next.js site built from `content/events/` and `organizers/` (ADR-0001), deployed on
Vercel at every push to `main`.

```
pnpm dev     # http://localhost:3000
pnpm build   # every page, City and Calendar, generated
```
