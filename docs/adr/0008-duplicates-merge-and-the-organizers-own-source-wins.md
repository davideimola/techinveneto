# Duplicates merge, and the Organizer's own Source wins

The same Event often arrives more than once: the FabLab's calendar republishes events of other
communities, a GDG event is also on Meetup, a Submission arrives before the Organizer's feed
lists it. The site shows it once.

The collector treats two Events as the same when:

- they share a **link** (a GDG event's public URL in the FabLab's description, a Meetup or
  Eventbrite link the GDG API gives), which is certain; or
- they are on the **same day**, start **within an hour** of each other, are in the **same City**,
  and their titles are **very similar** once normalised.

The merged Event takes its facts from the **Organizer's own Source**: a GDG event republished by
the FabLab is described by the GDG API, and the FabLab appears as *segnalato anche da*. That
Source also decides the Event's state: cancelled there is Cancelled, gone from there is Hidden,
whatever a copy elsewhere still says. Between two Sources that both belong to someone else, the
earlier one wins.

A Source known to carry other Organizers' Events says so in its Organizer file
(`republishes: true`), as the FabLab's calendar does. Its Events are always compared with every
other Source, and they never win against the original.

An Event republished from an Organizer that has **no Source** is not a duplicate: it is the only
copy there is. A rule in the republishing Organizer's file gives it its real Organizer (the
FabLab's *Coderdojo* sessions belong to CoderDojo Verona), and when that Organizer gets a Source
of its own, the two merge and the original wins.

An Event's file is never renamed, so when a copy was stored before its original arrived, the
copy's file is the one that stays, described from then on by the original. When two stored
Events turn out to be one, the other file stays too, Hidden, with `duplicateOf` naming the one
that is shown.

When titles are only somewhat similar, the collector does not guess: it opens or updates one
issue, *Possibili doppioni*, with each pair. The Moderator's answer, same or different, goes in
`corrections.yaml` and holds from then on.

`corrections.yaml` is also where every other hand decision lives, each keyed by the Event's
identity: hide an Event, pin its City or its Organizer, fix a title. The collector applies it
last, on every run, so a correction is never overwritten by a Source.
