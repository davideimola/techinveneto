// The social images (og:image): the night of the map, the mark, and Archivo, drawn at build by
// Satori through next/og. Colours are read from the brand's token file, so they live in one
// place even here, where CSS variables do not reach.

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import veneto from "@/lib/veneto.json";

export const OG_SIZE = { width: 1200, height: 630 };

const ROOT = process.cwd();
const font = (name: string) => readFile(join(ROOT, "src/lib/og", `archivo-${name}.woff`));

let tokens: Promise<Record<string, string>> | undefined;

/** Every `--name: #hex;` in docs/brand/tokens.css, from the light ground. */
function brand(): Promise<Record<string, string>> {
  tokens ??= readFile(join(ROOT, "docs/brand/tokens.css"), "utf8").then((css) => {
    const root = css.slice(0, css.indexOf("@media"));
    return Object.fromEntries(
      [...root.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]])
    );
  });
  return tokens;
}

/** The three rows of every image: the wordmark, the message, and the footer. */
interface Rows {
  top: ReactNode;
  middle: ReactNode;
  bottom: ReactNode;
}

export async function socialImage(rows: (c: Record<string, string>) => Rows) {
  const [c, wide, normal, semi] = await Promise.all([
    brand(),
    font("wide-800"),
    font("normal-400"),
    font("normal-600"),
  ]);
  const { top, middle, bottom } = rows(c);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        background: c.notte,
        color: c["notte-text"],
        fontFamily: "Archivo",
      }}
    >
      {top}
      {middle}
      {bottom}
    </div>,
    {
      ...OG_SIZE,
      fonts: [
        { name: "Archivo Wide", data: wide, weight: 800, style: "normal" },
        { name: "Archivo", data: normal, weight: 400, style: "normal" },
        { name: "Archivo", data: semi, weight: 600, style: "normal" },
      ],
    }
  );
}

/** The mark, with every province lit, or only one on a City's image. */
export function OgMark({
  c,
  city,
  size,
}: {
  c: Record<string, string>;
  city?: string;
  size: number;
}) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      {Object.entries(veneto.paths).map(([slug, d]) => {
        const fill = !city || city === slug ? c[`${slug}-fill`] : c["notte-deep"];
        return (
          <path
            key={slug}
            d={d}
            fill={fill}
            stroke={city ? fill : c.notte}
            strokeWidth={city ? 0.6 : 0.7}
            strokeLinejoin="round"
          />
        );
      })}
      {!city && (
        <path
          d={veneto.outline}
          fill="none"
          stroke={c["notte-text"]}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

/** The wordmark line at the top of every image. */
export function OgBrand({ c, city }: { c: Record<string, string>; city?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
      <OgMark c={c} city={city} size={56} />
      <div style={{ fontFamily: "Archivo Wide", fontSize: 34, letterSpacing: -0.5 }}>
        Tech in Veneto
      </div>
    </div>
  );
}

/** The address at the bottom, where a link preview has no room for one. */
export function OgFooter({ c, text }: { c: Record<string, string>; text: string }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        fontSize: 26,
        fontWeight: 600,
        color: c["notte-soft"],
      }}
    >
      <div>{text}</div>
      <div>techinveneto.it</div>
    </div>
  );
}
