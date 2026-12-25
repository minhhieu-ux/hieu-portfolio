"use client";

import { useSyncExternalStore } from "react";

// Whether the desktop shell is showing (the sidebar column, from 1024 wide:
// Tailwind's `lg`). Below it, phones and tablets get their own chrome
// (components/mobile-chrome.tsx), and what lives in the sidebar on desktop
// (the game, the clock, the disc) mounts once, in the right place for the
// width — never twice, hidden. The server renders the desktop; a smaller
// screen swaps over on hydration, under the preloader.
const QUERY = "(min-width: 1024px)";

const subscribe = (fn: () => void) => {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", fn);
  return () => mq.removeEventListener("change", fn);
};

export function useDesktop() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => true,
  );
}
