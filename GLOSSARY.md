# Tech in Veneto

The tech events of Veneto in one place, starting from Verona. It exists for one reader: the
**visitor**, anyone in the region who works with or around technology (developers, makers,
designers, data people, founders, security people) and wants to know what is on this week and
where. It is independent from every community it lists, Verona Devs and the GDG chapters included.

The site speaks Italian (ADR-0006). Each term below gives the word the code uses, the word the
interface shows, and the words to avoid.

## Language

**Event** (*evento*):
One gathering on one date: *a FabLab open evening*, *a meetup with two talks*, *a hackathon
weekend*. It has a title, a start and an end in Europe/Rome, a **Place**, a **City**, a link, one
or more **Topics**, an **Organizer** and the **Sources** it came from. A recurring entry becomes
one Event per occurrence. Each Event is a Markdown file in `content/events/` (ADR-0002).
_Avoid_: meetup (one kind of Event, not the word for all of them), happening, session.

**Series**:
The Events of one Organizer that share a title, three or more of them still to come and not
**Cancelled**: *the Repair Café of Scaligera FabLab*, *CoderDojo Verona*. Whether the Source
wrote one recurring entry, two, or none does not matter. The agenda and the map show a Series
once, at its next date, with its rhythm when its dates have one (*ogni 2° e 4° giovedì*); each of
its Events keeps its own page, which lists the other dates. A Cancelled date leaves the Series and
is shown on its own. A Calendar still carries every date. The interface never names it.
_Avoid_: recurring event (an Event is one date), RRULE or rule (the mechanism, not the concept).

**Organizer** (*organizzato da*; listed under *Le community di Verona*):
The community, association or company that runs an Event, as the visitor knows it: *Scaligera
FabLab*, *GDG Vicenza*. A file in `organizers/` with its home **City**, a one-line description,
**Topics**, a link and its **Sources**. Listed on its City's page even when it has no Source yet
(ADR-0007).
_Avoid_: community as a model name (not every Organizer is one), host, owner.

**Source** (*fonte*, never shown as such; *segnalato anche da* when it is not the Organizer's):
A place the collector reads Events from, belonging to one Organizer: *Scaligera FabLab's Google
Calendar*, *GDG Vicenza on gdg.community.dev*. A Source may carry Events of other Organizers
(the FabLab's calendar carries CoderDojo Verona's sessions). Submissions belong to a Source of
their own, *Segnalazioni*.
_Avoid_: feed (that word is ambiguous here, see **Calendar**), integration, channel.

**Adapter**:
The code that reads one kind of Source: `ical` for iCal feeds, `gdg` for the GDG platform's API.
One per kind of place, never one per Organizer (ADR-0002).
_Avoid_: scraper, connector, plugin.

**Collector**:
The scheduled GitHub Action that runs every Adapter, merges duplicates, applies corrections and
commits the Events that changed (ADR-0002).
_Avoid_: sync (it only reads), crawler, job.

**City** (*città*):
One of the seven provincial capitals, or **Online**: the primary filter of the site. Each has a
page, a colour and a Calendar; an Event elsewhere in the province is filed under it, with its
**Town** (ADR-0003, ADR-0007). On the site a colour always means a City (`docs/brand/`).
_Avoid_: location (that is the place, which is free text), province (the word the site uses is
the capital's name), area.

**Town** (*comune*):
Any of Veneto's 560 municipalities, when it is not the capital: *Thiene*, *San Giovanni
Lupatoto*. The Event shows it in place of the City's name and is listed on its province's City
page. An Organizer's home can be a Town too.
_Avoid_: village, locality, comune in code.

**Place** (*luogo*):
Where in the City an Event happens, as the Source wrote it: *311 Verona, Lungadige Galtarossa
21*. Free text, shown as is, and often missing.
_Avoid_: venue, address as a model name.

**Topic** (*tema*):
What an Event is about, from a closed list: *Dev*, *Maker*, *Design*, *Dati e AI*, *Startup*,
*Sicurezza*. The secondary filter, shown as text, never as a colour.
_Avoid_: tag, category, track.

**Submission** (*segnalazione*):
An Event proposed by someone outside any Source: through the *Segnala un evento* form, a pull
request, or the Moderator. Through the form it is a GitHub issue until the Moderator approves
it, and is never shown before (ADR-0004).
_Avoid_: proposal, request, report.

**Duplicate** (*doppione*):
Two Events from different Sources that are the same gathering. They merge into one, described
by the Organizer's own Source (ADR-0008).
_Avoid_: copy, clash.

**Correction** (*correzione*):
A hand decision about one Event, kept in `corrections.yaml` and applied after every Source:
hide it, pin its City or Organizer, fix its title, settle whether two Events are the same.
_Avoid_: override, patch, edit.

**Moderator**:
The person who approves Submissions, settles Duplicates and writes Corrections, all on GitHub.
One person today.
_Avoid_: admin, owner.

**Calendar** (*calendario*):
What the site publishes for visitors to subscribe to: one iCal URL for all of Veneto and one per
City (ADR-0005). *Aggiungi al tuo calendario* is the action that shows it.
_Avoid_: feed in the interface, export, ICS.

**Listed / Cancelled / Hidden**:
An Event's state. **Listed** is shown. **Cancelled** is shown marked *Annullato*, because the
Source said so and someone may have planned for it. **Hidden** is not shown: its Source stopped
listing it, or a Correction hid it. Nothing is ever deleted by the Collector.
_Avoid_: deleted, removed, draft.
