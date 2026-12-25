import type { Metadata } from "next";
import { Panel } from "@/components/panel";
import { WorkReel } from "@/components/work-reel";

export const metadata: Metadata = { title: "Work" };

// Work — Figma 36:1789: a strip of project covers, names on the left.
// The panel is the scroller; it snaps once per project.
export default function WorkPage() {
  return (
    <Panel label="Work" className="snap-y snap-mandatory overscroll-none! [scrollbar-width:none]">
      <WorkReel />
    </Panel>
  );
}
