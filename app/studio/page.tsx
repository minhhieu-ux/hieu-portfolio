import type { Metadata } from "next";
import { Studio } from "@/components/studio/studio";

// The studio: where projects are added and changed, from any device, behind a
// password (lib/studio). The page itself holds nothing: everything comes from
// /studio/api, which asks for the password.
export const metadata: Metadata = {
  title: "Studio",
  robots: { index: false, follow: false },
  openGraph: null,
  twitter: null,
};

export default function StudioPage() {
  return <Studio />;
}
