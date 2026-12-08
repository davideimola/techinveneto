# The City comes from the Place, then from the Source

The City filter is the reason the site exists, so every Event has exactly one **City**, from a
closed list of Veneto municipalities plus **Online**.

The collector resolves it in this order:

1. **The Adapter**, when the platform knows it: the GDG API gives the venue's city.
2. **The Place**: its text is matched against the list of municipalities, the longest name first
   so *San Giovanni Lupatoto* wins over a stray *Verona* in a street name. An online meeting URL
   with no address gives **Online**.
3. **The Organizer's home City**: many of the FabLab's Events have no place at all, and they are
   in Verona.
4. **A correction** (ADR-0008), which pins the City of one Event and survives every run.

No geocoding service: it would cost a dependency, a key and a privacy question for an answer
that a list of names gives well enough. The list starts with the seven provincial capitals and
grows when an Event needs a municipality it does not have.

The **Organizer** of an Event is its Source's, unless a rule in the Organizer file says
otherwise: the FabLab's calendar also carries CoderDojo Verona's sessions, so a rule maps titles
starting with *Coderdojo* to that Organizer. **Topics** follow the Organizer's, overridable per
Event.
