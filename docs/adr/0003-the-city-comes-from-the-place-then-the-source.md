# The City comes from the Place, then from the Source

The City filter is the reason the site exists, so every Event has exactly one **City**, from a
closed list of Veneto municipalities plus **Online**.

The sync resolves it in this order:

1. **The Place**: its text is matched against the list of municipalities, the longest name first
   so *San Giovanni Lupatoto* wins over a stray *Verona* in a street name. An online meeting URL
   with no address gives **Online**.
2. **The Source's default City**: the FabLab's Events are in Verona unless they say otherwise.
3. **The Moderator**, who can pin the City of a single Event; a pinned City survives every sync.

No geocoding service: it would cost a dependency, a key and a privacy question for an answer
that a list of names gives well enough. The list starts with the seven provincial capitals and
grows when an Event needs a municipality it does not have.

**Topics** follow the same rule without step 1: the Source's defaults, overridable per Event by
the Moderator or by the Submission.
