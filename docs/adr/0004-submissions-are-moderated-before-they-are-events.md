# Submissions are moderated before they are Events

Anyone can propose an Event with the *Segnala un evento* form, without an account. A
**Submission** is never shown while pending: the Moderator approves it, which creates an Event
in the *Segnalazioni* Source, or rejects it.

The form asks for what an Event needs (title, start, end, Place, City, link, Topics, Organizer)
and an optional contact address, used only to answer about that Submission and deleted with it.
It is protected by Cloudflare Turnstile and a per-address rate limit.

A Submission that points at an Organizer with a public calendar is a hint, not just an Event:
the better answer is to add that calendar as a Source.

## Consequences

- **The Moderator is one person today**, a single Google address, like the siblings' owner gate.
  More Moderators is a later decision, and the gate is the only thing it changes.
- **Nothing is published without a human**, so the site never lists spam or an Event outside
  its scope, at the price of a delay.
