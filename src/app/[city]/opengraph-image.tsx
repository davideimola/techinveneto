import { CAPITAL_NAMES, CAPITALS } from "@/lib/cities";
import { OG_SIZE, OgBrand, OgFooter, OgMark, socialImage } from "@/lib/og/image";

export const alt = "Gli eventi tech di una città del Veneto, su Tech in Veneto";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return CAPITALS.map((city) => ({ city }));
}

export default async function Image({ params }: { params: Promise<{ city: string }> }) {
  const { city } = await params;
  const name = CAPITAL_NAMES[city];
  return socialImage((c) => ({
    top: <OgBrand c={c} city={city} />,
    middle: (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 24, maxWidth: 680 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontFamily: "Archivo Wide",
              fontSize: 88,
              lineHeight: 1.02,
              letterSpacing: -2,
            }}
          >
            <div>Eventi tech a</div>
            <div style={{ color: c[`${city}-fill`] }}>{name}</div>
          </div>
          <div style={{ fontSize: 30, color: c["notte-soft"], lineHeight: 1.35 }}>
            {`Meetup, talk e serate maker a ${name} e provincia, e le community che li organizzano.`}
          </div>
        </div>
        <OgMark c={c} city={city} size={330} />
      </div>
    ),
    bottom: <OgFooter c={c} text="Aggiornato ogni mezz'ora dai calendari delle community" />,
  }));
}
