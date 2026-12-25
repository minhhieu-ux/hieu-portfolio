"use client";

// The preloader's "done": set once, when its curtain starts to lift
// (components/preloader.tsx). Page entrances wait for it, so on the first
// load they play as the page comes into view, not unseen under the
// curtain; after that (moving between pages) they play straight away.
let loaded = false;
const waiting = new Set<() => void>();

/** Runs `fn` once the preloader is done (now, if it is). Returns a cancel. */
export function whenLoaded(fn: () => void) {
  if (loaded) {
    fn();
    return () => {};
  }
  waiting.add(fn);
  return () => void waiting.delete(fn);
}

export function markLoaded() {
  if (loaded) return;
  loaded = true;
  const fns = [...waiting];
  waiting.clear();
  fns.forEach((fn) => fn());
}
