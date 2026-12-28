import type { Metadata } from "next";
import localFont from "next/font/local";
import { settings } from "@/lib/settings";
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
  description: settings.description,
  metadataBase: new URL(siteUrl),
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: settings.icon.main },
    ],
    apple: settings.icon.apple,
  },
  openGraph: {
    type: "website",
    siteName: "Minh Hiếu",
    images: [
      {
        url: settings.og.src,
        width: settings.og.width,
        height: settings.og.height,
        alt: siteTitle,
      },
    ],
  },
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
            start hidden and be revealed by GSAP without a flash. And marks
            Safari (every browser on an iPhone or iPad is one) and Edge as
            `lite`: they're slow at blurs, so they go without (lib/screen.ts) */}
        <script>{`(function(c,u){c.add('js');if(/Edg/.test(u)||(/AppleWebKit/.test(u)&&!/Chrome|Chromium|Android/.test(u)))c.add('lite')})(document.documentElement.classList,navigator.userAgent)`}</script>
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
