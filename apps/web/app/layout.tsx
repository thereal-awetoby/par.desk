import type { Metadata, Viewport } from "next";
import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

const TITLE = "Par — Tokenized stocks, ETFs & commodities on Solana, vs crypto";
const DESCRIPTION =
  "A dashboard comparing Solana tokenized stocks, ETFs and commodities with crypto, using CoinGecko's tokenized-asset data. One live chart across both worlds.";

// The link preview image is app/opengraph-image.jpg. metadataBase turns its path into a full URL
// on the live site; without it, Next.js points social previews at localhost.
export const metadata: Metadata = {
  metadataBase: new URL("https://par.asgaya.org"),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { type: "website", siteName: "Par", title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable} ${mono.variable}`}>
      <body>
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
