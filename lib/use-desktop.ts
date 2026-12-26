"use client";

import { useSyncExternalStore } from "react";
import { DESKTOP } from "@/lib/screen";

// Whether the desktop shell is showing (the sidebar column: lib/screen.ts,
// Tailwind's `lg`). Below it, phones and tablets get their own chrome
// (components/mobile-chrome.tsx), and what lives in the sidebar on desktop
// (the game, the clock, the disc) mounts once, in the right place for the
// width — never twice, hidden. The server renders the desktop; a smaller
// screen swaps over on hydration, before anything shows.
const subscribe = (fn: () => void) => {
  const mq = window.matchMedia(DESKTOP);
  mq.addEventListener("change", fn);
  return () => mq.removeEventListener("change", fn);
};

/** `server`: what the server renders, until hydration. */
export function useDesktop(server = true) {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DESKTOP).matches,
    () => server,
  );
}
