"use client";

// The map in 2D: shown at once while the 3D map loads, and for good where there is no WebGL.
// Each province is a link to its City page, so it works without JavaScript too, and a dot on a
// capital tells how many Events it has in the next month.

import Link from "next/link";
import { CAPITAL_NAMES } from "@/lib/cities";
import veneto from "@/lib/veneto.json";

interface Props {
  city?: string;
  /** Events in the next month per City slug. */
  counts: Record<string, number>;
}

export function StaticMap({ city, counts }: Props) {
  return (
    <svg className="static-map" viewBox="-2 -2 52 52" role="img" aria-label="Mappa del Veneto">
      {Object.entries(veneto.paths).map(([slug, d]) => {
        const lit = !city || city === slug;
        const n = counts[slug] ?? 0;
        return (
          <Link
            key={slug}
            href={slug === city ? "/" : `/${slug}`}
            scroll={false}
            aria-label={`${CAPITAL_NAMES[slug]}: ${n === 1 ? "1 evento" : `${n} eventi`} nel prossimo mese`}
          >
            <path
              d={d}
              className={lit ? "province lit" : "province"}
              style={{ fill: lit ? `var(--${slug}-fill)` : "var(--notte-deep)" }}
            />
          </Link>
        );
      })}
      {Object.entries(veneto.capitals).map(([slug, [x, y]]) => {
        const n = counts[slug] ?? 0;
        if (n === 0 || (city && city !== slug)) return null;
        return (
          // The count is already in the province's link label; the dot is only for the eye.
          // biome-ignore lint/a11y/noAriaHiddenOnFocusable: an SVG group, not focusable
          <g key={slug} className="capital" aria-hidden="true">
            <circle cx={x} cy={y} r={1.6 + Math.min(n, 10) * 0.12} />
            <text x={x} y={y + 0.55}>
              {n}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
