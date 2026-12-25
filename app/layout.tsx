import type { Metadata } from "next";
import localFont from "next/font/local";
import { PixelTrail } from "@/components/pixel-trail";
import { Preloader } from "@/components/preloader";
import { UiSounds } from "@/components/ui-sounds";
import { siteName } from "@/lib/site";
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
  title: { default: siteName, template: `%s · ${siteName}` },
  description: "Portfolio of Ngo Minh Hieu.",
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
        <script>{`document.documentElement.classList.add('js')`}</script>
      </head>
      <body className="flex min-h-full flex-col">
        <Preloader />
        {children}
        <UiSounds />
        <PixelTrail />
      </body>
    </html>
  );
}
