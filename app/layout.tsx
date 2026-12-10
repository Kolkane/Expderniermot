import type { Metadata, Viewport } from "next";
import { Bagel_Fat_One, Shantell_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const bagel = Bagel_Fat_One({ subsets: ["latin"], weight: "400", variable: "--bagel" });
const shantell = Shantell_Sans({ subsets: ["latin"], variable: "--shantell" });

const site = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const accroche = "Quel oiseau es-tu quand on te contredit ?";

export const metadata: Metadata = {
  metadataBase: new URL(site ? `https://${site}` : "http://localhost:3000"),
  title: "Dernier Mot",
  description: accroche,
  robots: { index: false, follow: false },
  openGraph: { title: "Dernier Mot", description: accroche, locale: "fr_FR", type: "website", images: [{ url: "/cartes/accueil.png", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
  themeColor: "#8fdbf5",
};

export default function Racine({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={`${bagel.variable} ${shantell.variable}`}>
      <body>{children}</body>
    </html>
  );
}
