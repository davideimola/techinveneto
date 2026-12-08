# Tech in Veneto

The tech events of Veneto in one place, starting from Verona. It exists for one reader: the
**visitor**, anyone in the region who works with or around technology (developers, makers,
designers, data people, founders, security people) and wants to know what is on this week and
where. It is independent from every community it lists, Verona Devs and GDG Verona included.

The site speaks Italian (ADR-0006). Each term below gives the word the code uses, the word the
interface shows, and the words to avoid.

## Language

**Event** (*evento*):
One gathering on one date: *a FabLab open evening*, *a meetup with two talks*, *a hackathon
weekend*. It has a title, a start and an end in Europe/Rome, a place, a **City**, a link, one or
more **Topics** and the **Source** it came from. A recurring entry in a Source becomes one Event
per occurrence (ADR-0002).
_Avoid_: meetup (one kind of Event, not the word for all of them), happening, session.

**Source** (*fonte*, never shown as such):
A public iCal feed that the sync reads, belonging to one **Organizer**: *Scaligera FabLab's
Google Calendar*. It carries a default **City** and default **Topics**, which its Events inherit
unless they say otherwise (ADR-0003). Submissions arrive through a Source of their own,
*Segnalazioni*.
_Avoid_: feed (that word is ambiguous here, see **Calendar**), integration, channel.

**Organizer** (*organizzato da*; listed under *Le community di Verona*):
The community, association or company that runs an Event, as the visitor knows it: *Scaligera
FabLab*, *GDG Verona*. Shown on every Event. It has a home **City**, a one-line description,
**Topics** and a link, and is listed on its City's page even when it has no **Source** yet
(ADR-0007).
_Avoid_: community as a model name (not every Organizer is one), host, owner.

**City** (*città*):
The municipality an Event takes place in, from a closed list of Veneto municipalities. The
primary filter of the site. An online Event has the City **Online** (ADR-0003). Each provincial
capital has its own colour, and on the site a colour always means a City (`docs/brand/`).
_Avoid_: location (that is the place, which is free text), province, area.

**Place** (*luogo*):
Where in the City an Event happens, as the Source wrote it: *311 Verona, via Sommacampagna 63*.
Free text, shown as is.
_Avoid_: venue, address as a model name.

**Topic** (*tema*):
What an Event is about, from a closed list: *Dev*, *Maker*, *Design*, *Dati e AI*, *Startup*,
*Sicurezza*. The secondary filter. Closed so that filtering stays useful.
_Avoid_: tag, category, track.

**Submission** (*segnalazione*):
An Event proposed by a visitor through the *Segnala un evento* form. It is **pending** until
the **Moderator** approves it, which turns it into an Event, or rejects it (ADR-0004). It is
never shown while pending.
_Avoid_: proposal, request, report.

**Moderator**:
The person who approves or rejects Submissions and manages Sources. One Google address today.
_Avoid_: admin, owner.

**Calendar** (*calendario*):
What the site publishes for visitors to subscribe to: one iCal URL for all of Veneto and one per
City (ADR-0005). *Aggiungi al tuo calendario* is the action that shows it.
_Avoid_: feed in the interface, export, ICS.

**Listed / Cancelled / Hidden**:
An Event's state. **Listed** is shown. **Cancelled** is shown marked *Annullato*, because the
Source said so and someone may have planned for it. **Hidden** is not shown: its Source stopped
listing it, or the Moderator hid it. Nothing is ever deleted by a sync.
_Avoid_: deleted, removed, draft.
