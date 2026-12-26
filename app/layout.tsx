import type { Metadata } from "next";
import localFont from "next/font/local";
import { PixelTrail } from "@/components/pixel-trail";
import { MobilePress } from "@/components/mobile-press";
import { Preloader } from "@/components/preloader";
import { UiSounds } from "@/components/ui-sounds";
import { siteTitle, siteUrl } from "@/lib/site";
import "./globals.css";

// Instrument Sans (SIL Open Font License — free to embed): all of the
// site's text.
const instrument = localFont({
  src: [
    { path: "./fonts/InstrumentSans-Regular.ttf", weight: "400" },
    { path: "./fonts/InstrumentSans-Medium.ttf", weight: "500" },
  ],
  variable: "--font-instrument",
});

// Sixrow (SIL Open Font License — free to embed): the pixel display face of
// the Work frame (36:1789) — menu labels and the project list.
const sixrow = localFont({
  src: [
    { path: "./fonts/Sixrow-Medium.ttf", weight: "500" },
    { path: "./fonts/Sixrow-Bold.ttf", weight: "700" },
  ],
  variable: "--font-sixrow",
});

export const metadata: Metadata = {
  title: siteTitle,
  description: "Portfolio of Ngo Minh Hieu.",
  // The link preview's picture is app/opengraph-image.jpg (2400×1260).
  metadataBase: new URL(siteUrl),
  openGraph: { type: "website", siteName: "Minh Hiếu" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${instrument.variable} ${sixrow.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Marks JS as available before paint, so [data-reveal] content can
            start hidden and be revealed by GSAP without a flash. */}
        {/* "seen": the preloader has played in this tab and this isn't a
            reload — a page loaded anew on the way round the site doesn't
            play it again (components/preloader.tsx). */}
        <script>{`document.documentElement.classList.add('js');try{if(sessionStorage.getItem('seen')&&performance.getEntriesByType('navigation')[0]?.type!=='reload')document.documentElement.classList.add('seen')}catch{}`}</script>
      </head>
      <body className="flex min-h-full flex-col">
        <Preloader />
        {children}
        <UiSounds />
        <MobilePress />
        <PixelTrail />
      </body>
    </html>
  );
}
