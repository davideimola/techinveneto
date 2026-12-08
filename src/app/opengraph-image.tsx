import { OG_SIZE, OgBrand, OgFooter, OgMark, socialImage } from "@/lib/og/image";

export const alt = "Tech in Veneto: gli eventi tech del Veneto, su una mappa delle sette province";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return socialImage((c) => ({
    top: <OgBrand c={c} />,
    middle: (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 24, maxWidth: 680 }}>
          <div
            style={{
              fontFamily: "Archivo Wide",
              fontSize: 84,
              lineHeight: 1.02,
              letterSpacing: -2,
            }}
          >
            Gli eventi tech del Veneto
          </div>
          <div style={{ fontSize: 30, color: c["notte-soft"], lineHeight: 1.35 }}>
            Meetup, serate maker, talk e hackathon, dai calendari delle community.
          </div>
        </div>
        <OgMark c={c} size={330} />
      </div>
    ),
    bottom: <OgFooter c={c} text="Verona, Vicenza, Padova, Venezia, Treviso, Belluno, Rovigo" />,
  }));
}
