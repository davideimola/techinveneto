# Submissions become files through a moderated issue

An Event that no Source carries reaches the site through one of four doors, and all of them end
in the same place: a Markdown file in `content/events/`, under the *Segnalazioni* Source.

1. **The *Segnala un evento* form**, for anyone, without an account. A Vercel function, behind
   Cloudflare Turnstile and a rate limit, opens a GitHub issue from an issue template with the
   Event's fields. The Moderator adds the `approvato` label and an Action writes the file and
   commits it; closing the issue without the label rejects it.
2. **A pull request** that adds the file directly, for those at ease with GitHub, as pisa.dev
   takes contributions. A check validates its fields.
3. **The Moderator**, writing the file or asking an assistant to.
4. **Later, Pearà**: a `/evento` command in the Verona Devs bot that opens the same issue as the
   form.

The form and the issue template write the same body, GitHub's issue-form shape
(`collector/submission.ts`), so one Action (`.github/workflows/approve.yml`) reads both. When a
body cannot be read (a date that is not a date, a City it cannot place), the Action says what to
fix in a comment and takes the label off, instead of guessing.

A Submission is never shown before it is approved. The issue is public, so the form asks for
**no contact address**: nothing personal is collected, and what would need a reply goes in the
issue's comments.

A Submission that points at an Organizer with a public calendar is a hint, not just an Event:
the better answer is to add that calendar as a Source.

The Moderator is one person today, moderating on GitHub. More Moderators is giving someone
triage rights on the repository.
