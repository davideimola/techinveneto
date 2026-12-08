import veneto from "@/lib/veneto.json";

/**
 * The seven provinces (docs/brand/README.md). With no City it is the mosaic closed by the ink
 * outline; with a City, the region is ink and only that province takes its colour.
 */
export function Mark({ city, size = 34, ground = "light" }: Props) {
  const ink = ground === "light" ? "var(--inchiostro)" : "var(--notte-text)";
  const gap = ground === "light" ? "var(--calce)" : "var(--notte)";
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" className="mark">
      {Object.entries(veneto.paths).map(([slug, d]) => {
        const lit = !city || city === slug;
        const fill = lit ? `var(--${slug}-fill)` : ink;
        return (
          <path
            key={slug}
            d={d}
            fill={fill}
            stroke={city ? fill : gap}
            strokeWidth={city ? 0.6 : 0.7}
            strokeLinejoin="round"
          />
        );
      })}
      {!city && (
        <path
          d={veneto.outline}
          fill="none"
          stroke={ink}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

interface Props {
  city?: string;
  size?: number;
  ground?: "light" | "dark";
}
