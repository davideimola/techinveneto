// When two Events from different Sources are the same gathering (ADR-0008). Pure functions:
// the Collector decides what to do with the verdict.

export type Verdict = "same" | "doubt" | "different";

/** What the comparison looks at, for one occurrence as one Source described it. */
export interface Comparable {
  title: string;
  /** ISO with the Rome offset; its first ten characters are the Rome day. */
  start: string;
  city: string;
  /** Every link the Event carries: its URL, platform links, links in its description. */
  links: string[];
}

const HOUR = 60 * 60 * 1000;
/** Title overlap at or above which two Events on the same day, hour and City are the same. */
export const SAME = 0.6;
/** Overlap at or above which they might be, and the Moderator is asked. */
export const DOUBT = 0.3;

export function compare(a: Comparable, b: Comparable): Verdict {
  const linksA = new Set(a.links.map(normalizeUrl));
  if (b.links.some((l) => linksA.has(normalizeUrl(l)))) return "same";

  if (a.start.slice(0, 10) !== b.start.slice(0, 10)) return "different";
  if (Math.abs(Date.parse(a.start) - Date.parse(b.start)) > HOUR) return "different";
  if (a.city !== b.city) return "different";

  const overlap = titleOverlap(a.title, b.title);
  if (overlap >= SAME) return "same";
  if (overlap >= DOUBT) return "doubt";
  return "different";
}

/**
 * Shared words over the shorter title's words, once both are normalised and stripped of the
 * words every event title has. A republished copy is often a shortened title (*Talk - Game Dev
 * Arena*), so the shorter one is the measure.
 */
export function titleOverlap(a: string, b: string): number {
  const wa = words(a);
  const wb = words(b);
  if (wa.size === 0 || wb.size === 0) return 0;
  let shared = 0;
  for (const w of wa) if (wb.has(w)) shared++;
  return shared / Math.min(wa.size, wb.size);
}

const STOP = new Set(
  (
    "il lo la i gli le l un una uno di da del della dei degli delle dal dalla e ed a al alla ai in " +
    "nel nella con per su sul tra fra the an of and to for on at with by " +
    "talk workshop workshp meetup evento event serata incontro parte part"
  ).split(" ")
);

function words(title: string): Set<string> {
  return new Set(
    title
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 1 && !STOP.has(w))
  );
}

/** `https://www.Example.com/a/?utm=x#y` and `example.com/a` are the same link. */
export function normalizeUrl(url: string): string {
  return url
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/^www\./, "")
    .replace(/[?#].*$/, "")
    .replace(/\/+$/, "");
}

/** The links written in a description, where a republished copy usually names the original. */
export function linksIn(text: string | undefined): string[] {
  return text ? [...text.matchAll(/https?:\/\/[^\s)\]>"']+/g)].map((m) => m[0]) : [];
}
