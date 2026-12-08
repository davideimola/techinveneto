// Cities and towns, and how a Place becomes one (ADR-0003, ADR-0007).
//
// A **City** is one of the seven provincial capitals: it has a page, a colour, a Calendar, and
// it is the filter. A **Town** is any of Veneto's 560 municipalities: an Event in Thiene is
// filed under Vicenza, its province, and shows "Thiene".

import MUNICIPALITIES from "./municipalities.json" with { type: "json" };

export const ONLINE = "online";

/** The Cities with a page, by slug, plus Online. */
export const CITIES: Record<string, string> = {
  verona: "Verona",
  vicenza: "Vicenza",
  padova: "Padova",
  venezia: "Venezia",
  treviso: "Treviso",
  belluno: "Belluno",
  rovigo: "Rovigo",
  [ONLINE]: "Online",
};

/** `Verona` → `verona`, for the seven provincial capitals. */
export const CAPITALS_BY_NAME: Record<string, string> = Object.fromEntries(
  Object.entries(CITIES)
    .filter(([slug]) => slug !== ONLINE)
    .map(([slug, name]) => [name, slug])
);

/** A province's code, as an address writes it (`VE`), → its City. */
export const CITY_BY_PROVINCE_CODE: Record<string, string> = {
  VR: "verona",
  VI: "vicenza",
  PD: "padova",
  VE: "venezia",
  TV: "treviso",
  BL: "belluno",
  RO: "rovigo",
};

/** Where an Event is: its City (the province's capital, or Online), and its Town if another. */
export interface Location {
  city: string;
  town?: string;
}

const TOWNS = MUNICIPALITIES as Record<string, { name: string; province: string }>;

/**
 * Names that are also everyday words or other places (*Nove*, *Paese*, *Garda*, *Mira*): they
 * count only where an address ends, as in "Via Roma 1, Nove", never in the middle of a Place.
 */
const AMBIGUOUS = new Set([
  "Arre",
  "Calto",
  "Canda",
  "Cona",
  "Dolo",
  "Fonte",
  "Garda",
  "Laghi",
  "Malo",
  "Masi",
  "Mira",
  "Nove",
  "Paese",
  "Palù",
  "Stra",
]);

const MATCHERS = Object.values(TOWNS).map(({ name, province }) => ({
  name,
  province,
  re: new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(name)}(?![\\p{L}\\p{N}])`, "gu"),
}));

const ONLINE_HINT = /https?:\/\/|meet\.google|zoom\.us|teams\.microsoft|\bonline\b/i;

/**
 * The Location a Place names, or undefined when it names none. An address ends with its town,
 * so the town named last wins: "Via Verona 3, Thiene" is in Thiene. Names are matched with
 * their capital letter, as places are written.
 */
export function cityFromPlace(place: string | undefined): Location | undefined {
  if (!place) return undefined;
  const tail = addressTail(place);
  let best: { name: string; province: string; end: number } | undefined;
  for (const m of MATCHERS) {
    if (AMBIGUOUS.has(m.name) && !tail.endsWith(m.name)) continue;
    for (const hit of place.matchAll(m.re)) {
      const end = (hit.index ?? 0) + m.name.length;
      if (!best || end > best.end || (end === best.end && m.name.length > best.name.length)) {
        best = { name: m.name, province: m.province, end };
      }
    }
  }
  if (best) return toLocation(best.name, best.province);
  if (ONLINE_HINT.test(place)) return { city: ONLINE };
  return undefined;
}

/** A slug written by hand (an Organizer's home, a Correction): a City or any town. */
export function resolveCity(slug: string): Location | undefined {
  if (slug in CITIES) return { city: slug };
  const town = TOWNS[slug];
  return town ? toLocation(town.name, town.province) : undefined;
}

export function isCity(slug: string): boolean {
  return resolveCity(slug) !== undefined;
}

function toLocation(name: string, province: string): Location {
  return CITIES[province] === name ? { city: province } : { city: province, town: name };
}

/** "Via Roma 1, 36016 Thiene VI, Italia" → "Via Roma 1, 36016 Thiene". */
function addressTail(place: string): string {
  return place
    .trim()
    .replace(/,?\s*(Italia|Italy)$/i, "")
    .replace(/\s*\(?\b(VR|VI|PD|VE|TV|BL|RO)\b\)?$/, "")
    .trim();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
