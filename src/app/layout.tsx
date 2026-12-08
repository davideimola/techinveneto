import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://techinveneto.it"),
  title: {
    default: "Tech in Veneto: gli eventi tech del Veneto",
    template: "%s | Tech in Veneto",
  },
  description:
    "Meetup, serate maker, talk e hackathon in Veneto, dai calendari delle community. Filtra per città e aggiungili al tuo calendario.",
  openGraph: { siteName: "Tech in Veneto", locale: "it_IT", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#141e24",
};

export default function RootLayout({
  children,
  drawer,
}: {
  children: ReactNode;
  /** An Event opened from the agenda (`@drawer/(.)eventi`). */
  drawer: ReactNode;
}) {
  return (
    <html lang="it">
      <body>
        {children}
        {drawer}
      </body>
    </html>
  );
}
