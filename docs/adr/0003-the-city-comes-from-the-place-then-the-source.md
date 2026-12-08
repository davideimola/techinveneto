# The City comes from the Place, then from the Source

The City filter is the reason the site exists, so every Event has exactly one **City**: one of the
seven provincial capitals, or **Online**. An Event elsewhere in Veneto keeps its **Town** (any of
the 560 municipalities, `collector/municipalities.json`, from ISTAT through openpolis) and is
filed under its province's capital.

The collector resolves it in this order:

1. **The Adapter**, when the platform knows it: the GDG API gives the venue's city.
2. **The Place**: its text is matched against the municipalities, and the one named last wins,
   because an address ends with its town: "Via Verona 3, Thiene" is in Thiene. Names are matched
   with their capital letter, and names that are also everyday words (*Nove*, *Paese*, *Garda*)
   count only where the address ends. An online meeting URL with no address gives **Online**.
3. **The Organizer's home City**: many of the FabLab's Events have no place at all, and they are
   in Verona.
4. **A correction** (ADR-0008), which pins the City of one Event and survives every run.

No geocoding service: it would cost a dependency, a key and a privacy question for an answer
that a list of names gives well enough.

The **Organizer** of an Event is its Source's, unless a rule in the Organizer file says
otherwise: the FabLab's calendar also carries CoderDojo Verona's sessions, so a rule maps titles
starting with *Coderdojo* to that Organizer. **Topics** follow the Organizer's, overridable per
Event.
