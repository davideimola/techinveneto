// The closed list of Cities, and how a Place becomes one (ADR-0003).

export const ONLINE = "online";

/**
 * Municipalities the site knows, by slug. It starts with the seven provincial capitals and
 * grows when an Event needs one it does not have (ADR-0003).
 */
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

const ONLINE_HINT = /https?:\/\/|meet\.google|zoom\.us|teams\.microsoft|\bonline\b/i;

// Longest name first, so a longer municipality wins over a shorter one inside a street name.
const BY_LENGTH = Object.entries(CITIES)
  .filter(([slug]) => slug !== ONLINE)
  .sort(([, a], [, b]) => b.length - a.length);

/** The City a Place names, or undefined when it names none. */
export function cityFromPlace(place: string | undefined): string | undefined {
  if (!place) return undefined;
  for (const [slug, name] of BY_LENGTH) {
    if (new RegExp(`\\b${escapeRegExp(name)}\\b`, "i").test(place)) return slug;
  }
  if (ONLINE_HINT.test(place)) return ONLINE;
  return undefined;
}

export function isCity(slug: string): boolean {
  return slug in CITIES;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
