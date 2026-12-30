"use client";

import { MOTION_OK } from "@/lib/gsap";
import { isDesktop } from "@/lib/screen";
import { studyAt } from "@/lib/study-url";

// Hiếu on phones and tablets (components/mobile-buddy.tsx).
//  - Opening the site on Work he walks in to his desk while the first covers
//    load; then the cards come up from the foot and throw him out
//    (components/all-work.tsx). Once a visit, and only there: opened on another
//    page, on a case study, with reduced motion or on a desktop there's none.
//  - Between pages he's there for a moment, going from what he does on the one
//    to what he does on the next, as in the desktop's sidebar, till the next
//    page comes up and throws him out (lib/leave.ts).

type Phase = "wait" | "lift" | "off";
/** Brings the cards up. `top`: where the first one's edge is, px from the
 *  screen's top. */
type Rise = (top: (y: number) => void, end: () => void) => void;

let phase: Phase =
  typeof window !== "undefined" &&
  window.location.pathname === "/" &&
  studyAt() < 0 &&
  !isDesktop() &&
  window.matchMedia(MOTION_OK).matches
    ? "wait"
    : "off";
let rise: Rise | null = null;

const listeners = new Set<() => void>();
const to = (p: Phase) => {
  if (phase === p) return;
  phase = p;
  listeners.forEach((l) => l());
};

/** Takes the visitor from one page to the next. `carry`: the edge that comes
 *  up under him, px from the screen's top. */
type Guide = {
  come: (href: string) => void;
  carry: (top: number) => void;
  go: () => void;
};
let guide: Guide | null = null;

export const buddy = {
  phase: () => phase,
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
  /** The list is there, its cards waiting out of sight. */
  cards(r: Rise) {
    rise = r;
    return () => {
      if (rise === r) rise = null;
    };
  },
  ready: () => !!rise,
  lift(top: (y: number) => void) {
    if (phase !== "wait") return;
    to("lift");
    if (rise) rise(top, () => to("off"));
    else to("off");
  },
  /** He's ready to be sent for (or, null, isn't). */
  serve: (g: Guide | null) => void (guide = g),
  guide: () => (phase === "off" ? guide : null),
  /** Another page asked for, or the screen turned into a desktop. */
  drop() {
    if (phase === "wait")
      rise?.(
        () => {},
        () => {},
      );
    to("off");
  },
};
