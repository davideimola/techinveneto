import { CAPITALS } from "@/lib/cities";
import { cityName, getEvent, getOrganizers, getShownEvents } from "@/lib/content";
import { formatFullDate, formatTime } from "@/lib/format";
import { OG_SIZE, OgBrand, OgFooter, OgMark, socialImage } from "@/lib/og/image";

export const alt = "Un evento tech in Veneto, su Tech in Veneto";
export const size = OG_SIZE;
export const contentType = "image/png";

export async function generateStaticParams() {
  return (await getShownEvents()).map((e) => ({ id: e.id }));
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = await getEvent(id);
  const organizers = await getOrganizers();
  const organizer =
    organizers.find((o) => o.slug === e?.organizer)?.name ?? e?.organizerName ?? e?.organizer ?? "";
  const lit = e && CAPITALS.includes(e.city) ? e.city : undefined;
  const title = e?.title ?? "Evento";
  const when = e
    ? `${capitalize(formatFullDate(e.start))}, ${formatTime(e.start)}, ${e.town ?? cityName(e.city)}`
    : "";
  return socialImage((c) => ({
    top: <OgBrand c={c} city={lit} />,
    middle: (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 48,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 22, maxWidth: 760 }}>
          <div
            style={{
              fontSize: 32,
              fontWeight: 600,
              color: lit ? c[`${lit}-fill`] : c["notte-soft"],
            }}
          >
            {when}
          </div>
          <div
            style={{
              fontFamily: "Archivo Wide",
              fontSize: title.length > 48 ? 56 : 72,
              lineHeight: 1.05,
              letterSpacing: -1.5,
            }}
          >
            {title}
          </div>
          {e?.status === "cancelled" ? (
            <div style={{ fontSize: 30, fontWeight: 600, color: c["vicenza-fill"] }}>Annullato</div>
          ) : null}
        </div>
        <OgMark c={c} city={lit} size={220} />
      </div>
    ),
    bottom: <OgFooter c={c} text={`Organizza ${organizer}`} />,
  }));
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
