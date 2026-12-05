import type { Metadata, Viewport } from "next";
import "./globals.css";
import Providers from "./providers";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import Decorations from "@/components/Decorations";

export const metadata: Metadata = {
  title: "Unwrap: gifts that grow",
  description: "Gift Bitcoin, gold or a slice of Apple, priced in your currency, locked until the day it opens.",
  metadataBase: new URL(process.env.SITE_URL || "https://unwraptx.vercel.app"),
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#fbf9f7", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body>
        <div className="ambient" aria-hidden />
        <div className="grain" aria-hidden />
        <Providers>
          <Nav />
          <main>{children}</main>
          <Footer />
          <Decorations />
          <div id="fx-layer" aria-hidden className="pointer-events-none fixed inset-0 z-[60]" />
        </Providers>
      </body>
    </html>
  );
}
