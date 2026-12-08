# Brand

Decided with Davide on 2026-12-08. `tokens.css` holds every value, `mark/` holds the marks, and
`../../prototypes/hero.html` is the hero these decisions were tried on (sample Events).

## Direction

Recognisably Veneto, and playful where it helps: the region itself is the brand. No lion of
Saint Mark: it is institutional and politically loaded, and a neutral aggregator must not look
like the Region or a party.

## The mark: the seven provinces

The outline of Veneto, divided into its seven provinces, each in its City's colour, closed by
an ink outline so the shape holds at 16px (`mark/mark.svg`). It is the official mark: favicon,
social avatars, the wordmark.

On a City page the mark **lights up that City**: the region in ink, its province in colour
(`mark/mark-<city>.svg`). The mark follows the filter.

The shapes come from openpolis/geojson-italy province boundaries, simplified. Still to do: a
smoother hand-drawn outline, and a dedicated 16px favicon with fewer points.

## Lockups

The mark and the name in **Archivo expanded, weight 800**, in four arrangements:

1. **Horizontal**, one line: the site header, email signatures, slides.
2. **Horizontal on two lines** (*Tech in / Veneto*): square or narrow places, social headers,
   the phone footer.
3. **Stacked**, mark above the name: stickers, posters, roll-ups, square images.
4. **With the City**: the mark lit on its province, and the City's name below in its `-text`
   colour (`-text-dark` on night). The header of a City page and the base of its social image.

Below 24px the mark is used alone; from 24px up, mark and name.

## City colours

One colour per provincial capital, from its crest or its teams. Where two cities share colours
(three red and white crosses, two gialloblù), the clash goes to another element of the city.

| City | Colour | From |
|---|---|---|
| Verona | Giallo scaligero `#e2a823` | gold cross on azure in the crest; Hellas gialloblù |
| Vicenza | Rosso berico `#c4332d` | silver cross on red in the crest; biancorossi |
| Padova | Verde Orto botanico `#2f7d52` | its crest is Vicenza's colours reversed, so a place: the first university botanical garden |
| Venezia | Arancio lagunare `#e2661f` | Venezia's arancioneroverde; the red of the gonfalone would clash with Vicenza |
| Treviso | Celeste trevigiano `#4a9fd6` | biancocelesti |
| Belluno | Blu dolomitico `#24519e` | azure field of the crest; gialloblù |
| Rovigo | Rosa del Polesine `#d4588c` | "città delle rose"; the rugby rossoblù is taken |

Each has a `-fill` for areas and a `-text` shade that reads at 4.5:1 or more on its ground. All
of Veneto uses ink: no city speaks for the region.

**Topics are not coloured**: they are text labels. Colour means City, and only City.

## Type

**Archivo**, one family. Its width axis is the second voice: expanded (`wdth` 125) and heavy
for the wordmark, the City and the dates; normal width for everything read. Tabular numbers for
times.

## Motion

The site dares here, on purpose. The hero is a **3D map of Veneto** (three.js):

1. **The mosaic assembles**: on load the seven provinces fly in and lock into place.
2. **The map is alive**: every Event of the week is a column of light rising from its City.
   On a wide screen the map turns when dragged and leans with the pointer; on a phone it does
   neither, and a tap only picks a province, so the map never competes with scrolling.
3. **The week lights up**: the map stays put while the agenda scrolls, and the columns of the
   day being read rise and glow. Hovering an Event pulses its column. On a phone the map no
   longer follows the agenda (see *On a phone*): the next day with Events stays lit.
4. **Choosing a City** flies the camera to its province, which lights up while the others go
   dark, like the mark. The City is chosen by clicking the province or with a select styled to
   the brand (ADR-0007).

Everything works without motion: with `prefers-reduced-motion` the map appears assembled and
changes without travelling.

## On a phone

Below 960px, tablets in portrait included, there is one narrow layout for the home and the City
pages:

- The map sits on top, tall (58% of the screen), and leaves with the scroll. It does not stay
  on screen while the agenda is read: the visitor comes for the agenda, and the map is the
  first thing seen, not a frame around the reading.
- The headline, the lede and the credit open the agenda, on calce, never over the map.
- City and Topics share one bar that sticks at the top of the agenda; the City picker opens
  downwards. Tapping a province on the map is the other way to choose a City.
- The header leaves with the map. The drawer is a sheet from the bottom.

Three layouts were tried on real phones (issue #3, branch `prototype/phone-layout`): the map
shrinking to a strip that keeps following the agenda, this one, and the 2D map in its place.
This one won.

## Social images

Every page has its own og:image, drawn at build (`src/app/**/opengraph-image.tsx`, helpers in
`src/lib/og/`): the night ground, the wordmark, and the mark. The home shows the whole mosaic and
*Gli eventi tech del Veneto*; a City page lights its province and names the City in its colour;
an Event shows its date, City and Organizer, with its province lit. The images read their colours
from `tokens.css` at build, and use static Archivo instances because Satori cannot read the
variable font.

## Grounds

The map is always **night** (`--notte`); everything read is on **calce**. The contrast separates
the show from the tool, and an agenda people consult often reads better light. A dark theme
for the reading side may come later, following the system setting; the map stays night either
way.

## Rules

- An Event is a row in a day, not a card. Days are separated by a heavy rule, Events inside a
  day by a light one.
- Radius only on what you press. No shadows on content, no gradients except the night sky of
  the map.
- A Cancelled Event stays in place, struck through, marked *Annullato*.
- The footer says who runs the site (ADR-0001): *Tech in Veneto è curato da Davide Imola*,
  linking to davideimola.dev, beside the line that it belongs to none of the communities it
  lists.

## Still open

- **Tone of voice**: plain Italian, second person, short sentences. To confirm.
