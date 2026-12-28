"use client";

import { AllWork } from "@/components/all-work";
import { WorkReel } from "@/components/work-reel";
import { useDesktop } from "@/lib/use-desktop";

/** Work's front page: the strip of covers on desktop; on phones and tablets
 *  every project in a list, with a search (Figma 110:5716). The server sends
 *  the list, whose pictures load as they're needed; a desktop swaps to the
 *  strip on hydration, before anything shows. */
export function WorkHome() {
  return useDesktop(false) ? (
    <WorkReel />
  ) : (
    // (not laid out on a desktop meanwhile: its covers would start loading)
    <div className="contents [.js_&]:lg:hidden">
      <AllWork base="/" />
    </div>
  );
}
