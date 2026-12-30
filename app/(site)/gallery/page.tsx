import type { Metadata } from "next";
import { Panel } from "@/components/panel";
import { Showreel } from "@/components/showreel";
import { metaOf } from "@/lib/site";

export const metadata: Metadata = metaOf("gallery");

// Gallery: the Dribbble shots as a three-column wall to browse — drifting
// columns that scroll opposite ways, click a shot to open it (components/showreel.tsx).
export default function GalleryPage() {
  return (
    <Panel label="Gallery — selected shots">
      <h1 className="sr-only">Gallery</h1>
      <Showreel />
    </Panel>
  );
}
