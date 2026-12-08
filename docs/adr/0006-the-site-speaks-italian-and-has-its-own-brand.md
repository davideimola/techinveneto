# The site speaks Italian and has its own brand

The visitors are in Veneto and the Events are in Italian, so the public site and the Moderator's
screens are in **Italian**. The code, the docs and the commits stay in English, and `GLOSSARY.md`
maps every term to the word the interface shows.

The brand is **its own**, not the owner's (`@davideimola/brand` is not a dependency here), for
the same reason the site is independent (ADR-0001). It is designed before the pages, in this
order: mark, identity, tokens, pages. It lives in `docs/brand/`, and its tokens live in one CSS
file the pages spend and never bypass.
