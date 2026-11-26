import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ShopChrome } from "@/components/layout/ShopChrome";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Kern & Krost — Artisan Bakery",
    template: "%s · Kern & Krost",
  },
  description: "Slow-fermented sourdough, traditional recipes, baked fresh every morning. Order online, pick up warm.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // translate="no": Chrome's auto-translate rewrites text nodes behind React's back and
    // crashes the page ("Cannot read properties of null (reading 'removeChild')").
    // suppressHydrationWarning: extensions (Grammarly, dark mode…) add attributes to <html>/<body>.
    <html lang="en" translate="no" suppressHydrationWarning>
      <head>
        <meta name="google" content="notranslate" />
        {/* Museo Sans Rounded via Adobe Fonts */}
        <link rel="preconnect" href="https://use.typekit.net" crossOrigin="" />
        <link rel="stylesheet" href="https://use.typekit.net/axt4tft.css" />
        {/* Handwritten accent (baker initials, name on the pickup bag) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&display=swap" />
      </head>
      <body suppressHydrationWarning>
        <StoreProvider>
          <ShopChrome>
            <main>{children}</main>
          </ShopChrome>
        </StoreProvider>
      </body>
    </html>
  );
}
