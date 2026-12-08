# Every City has a page, with its Events and its communities

The City is the primary filter (ADR-0003), so it is a place, not a query parameter: each City has
its own page at `/<city>` (`/verona`), and `/` is all of Veneto. A link to the Verona page is a
link someone can share, and every page is cached and indexable on its own.

A City page has two parts:

- **Its Events**, grouped by day, as on the home page.
- **Its communities**: every **Organizer** whose home City it is, with its description, Topics,
  link and next Event. An Organizer without a public calendar is listed too. Its entry is the
  natural place to ask for one, and a listed community is one more reason for the site to exist.

The City is chosen in two ways that lead to the same page:

- **On the map**: clicking a province on the 3D map selects its capital's City.
- **With a select** next to the headline, styled to the brand, which is the way in from a
  keyboard, a screen reader and a phone.

Towns that are not provincial capitals are listed on their province's City page, Events and
communities alike, showing their own name: Megahub is one of *Le community di Vicenza*, in
Thiene. A Town gets a page of its own only if it ever has enough Events to need one.
