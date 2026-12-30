"use client";

import { type FocusEvent, useSyncExternalStore } from "react";

// What the mouse is on in the sidebar, for the figure to act out before any
// click: a menu item (its href: that page's scene), "play" (Start game) or
// "music" (the record player).

const IN = 120; // ms: not for a mouse only passing by
const OUT = 500; // …nor back at once

let at: string | null = null;
let timer = 0;
let next: string | null = null; // what the timer sets
const all = new Set<() => void>();
const set = (to: string | null) => {
  window.clearTimeout(timer);
  if (to === at) return;
  at = to;
  all.forEach((l) => l());
};
const on = (l: () => void) => {
  all.add(l);
  return () => void all.delete(l);
};

/** Forgets `what` at once (it's gone from under the mouse). */
export const unpeek = (what: string) => {
  if (next === what) window.clearTimeout(timer);
  if (at === what) set(null);
};

/** Handlers for the link or button that shows `what`. */
export const peeking = (what: string) => {
  const later = (to: string | null, ms: number) => () => {
    window.clearTimeout(timer);
    next = to;
    timer = window.setTimeout(() => set(to), ms);
  };
  return {
    onPointerEnter: later(what, IN),
    onPointerLeave: later(null, OUT),
    // (by the keyboard: not for coming back to the window after a click)
    onFocus: (e: FocusEvent) => {
      if (e.target.matches(":focus-visible")) later(what, IN)();
    },
    onBlur: later(null, OUT),
  };
};

export const usePeek = () =>
  useSyncExternalStore(
    on,
    () => at,
    () => null,
  );
