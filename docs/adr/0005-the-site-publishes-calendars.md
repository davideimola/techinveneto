# The site publishes Calendars

The site publishes what it aggregates as iCal, so a visitor can subscribe once and see every Event
in their own calendar app:

- `/calendario.ics` for all of Veneto;
- `/calendario/<city>.ics` for one City (`/calendario/verona.ics`).

Each Event can also be saved on its own, from `/eventi/<id>/evento.ics`, with the same UID, so
saving one and later subscribing never makes two.

They are static files generated at build from `content/events/`, like every page. A Calendar
holds Listed and Cancelled Events from 30 days ago to six months ahead. Each Event keeps a stable
UID of its own (`<event id>@techinveneto.it`), never the Source's, so a subscriber sees one copy
even when an Organizer's own calendar is also subscribed and the two later diverge. Cancelled
Events are written with `STATUS:CANCELLED`, so subscribed apps cross them out.

Every Event links back to its Organizer's page: the site is a door to the communities, not a
replacement for them.

An Event opened from the agenda shows in a drawer over it, with the map flying to its City; the
address is still `/eventi/<id>`, and the same address opened directly is a full page, so every
link that is shared, indexed or written in a Calendar stays one link.
