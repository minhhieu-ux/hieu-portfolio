"use client";

import { useSyncExternalStore } from "react";

// Which Work project's case study is open (a slot of `reel`), shared between
// the Work reel (in the panel) and the layout around it: the "Available"
// tag and the clock step aside, and the sidebar's Work item and logo close
// it. The reel publishes it and registers how to
// close; everything else only reads it, or asks to close.
let open: number | null = null;
let aside = false; // a cover is opening out, open, or not yet home
let foot = false; // the case study's foot is in view: the panel shows its frame
let closer: (() => void) | null = null;
const listeners = new Set<() => void>();

export const workOpen = {
  set(i: number | null) {
    if (i === open) return;
    open = i;
    listeners.forEach((l) => l());
  },
  /** From the click: the cover is on its way out (or back). Cheap things
   *  (the "Available" tag) follow this at once; the sidebar swaps only
   *  once the cover has filled the panel, when nothing moves. */
  aside(on: boolean) {
    if (on === aside) return;
    aside = on;
    listeners.forEach((l) => l());
  },
  /** The case study's foot came into view (or went): the panel's frame
   *  shows round it, so the foot reads as a card like the sidebar's. */
  foot(on: boolean) {
    if (on === foot) return;
    foot = on;
    listeners.forEach((l) => l());
  },
  /** The reel says how it closes its study; returns the unregister. */
  onClose(fn: () => void) {
    closer = fn;
    return () => {
      if (closer === fn) closer = null;
    };
  },
  close() {
    closer?.();
  },
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Whether a cover is opening, open, or closing (but the tag may show). */
export function useWorkAside() {
  return useSyncExternalStore(
    subscribe,
    () => aside,
    () => false,
  );
}

/** Whether the open case study's foot is in view. */
export function useWorkFoot() {
  return useSyncExternalStore(
    subscribe,
    () => foot,
    () => false,
  );
}

/** The open project (a slot of `reel`), or null. */
export function useWorkOpen() {
  return useSyncExternalStore(
    subscribe,
    () => open,
    () => null,
  );
}
