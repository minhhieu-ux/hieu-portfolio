"use client";

import { useEffect } from "react";
import { autoMusic } from "@/lib/music";
import { whenLoaded } from "@/lib/preload";
import { play } from "@/lib/sound";

// Site-wide UI sounds: a soft tick when the mouse enters a link or button,
// and a tap when one is clicked (a real click: not a swipe, a right click
// or a press dragged away). Places where the pointer crosses targets all
// the time (the showreel, the Work name list) are marked
// `data-quiet-hover`: no hover tick there, it would just be noise; clicks
// still sound. Everything is silent while the record player is off.
// Mounted once in the root layout.
const TARGETS = 'a[href], button, [role="button"]';

export function UiSounds() {
  // The sound is on by default, once the preloader is done (lib/music.ts).
  useEffect(() => whenLoaded(autoMusic), []);

  useEffect(() => {
    let current: Element | null = null;
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = e.target as Element | null;
      const target = el?.closest?.(TARGETS) ?? null;
      if (target && target !== current && !target.closest("[data-quiet-hover]"))
        play("hover");
      current = target;
    };
    const onClick = (e: MouseEvent) => {
      const hit = (e.target as Element | null)?.closest?.(TARGETS);
      // The game's buttons make the game's own sounds.
      if (hit && !hit.matches("[data-quiet]")) play("click");
    };
    document.addEventListener("pointerover", onOver);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("click", onClick);
    };
  }, []);
  return null;
}
