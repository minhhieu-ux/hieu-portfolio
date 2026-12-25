"use client";

import { useEffect } from "react";

// Touch: every link and button answers the finger — it sinks a little while
// pressed and springs back on release (held long enough that a quick tap
// shows too). Marked [data-press] meanwhile, so raised cards can go
// pressed-in (components/mobile-chrome.tsx). A press that turns into a
// scroll lets go. The `scale` property, not a transform: it never fights
// GSAP. Covers and shots that open out from their place are left alone, and so is
// the music dial ([data-still]): it stays its size.
const TARGETS = "a[href], button";
const SKIP = "[data-card-link], [data-card-open], [data-shot], [data-still]";
const HOLD = 130; // ms

export function MobilePress() {
  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let el: HTMLElement | null = null;
    let since = 0;
    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      up();
      const hit = (e.target as Element | null)?.closest?.<HTMLElement>(TARGETS);
      if (!hit || hit.matches(SKIP)) return;
      el = hit;
      since = performance.now();
      hit.dataset.press = "";
      if (!calm.matches)
        hit.animate([{ scale: 1 }, { scale: 0.95 }], {
          id: "press",
          duration: 110,
          easing: "ease-out",
          fill: "forwards",
        });
    };
    const up = () => {
      const was = el;
      el = null;
      if (!was) return;
      window.setTimeout(
        () => {
          if (was === el) return; // pressed again
          delete was.dataset.press;
          const held = was.getAnimations().filter((a) => a.id === "press");
          if (!held.length) return;
          was.animate([{ scale: 0.95 }, { scale: 1 }], {
            duration: 380,
            easing: "cubic-bezier(0.34, 1.56, 0.64, 1)",
          });
          held.forEach((a) => a.cancel());
        },
        Math.max(0, HOLD - (performance.now() - since)),
      );
    };
    document.addEventListener("pointerdown", down);
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", up);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", up);
    };
  }, []);
  return null;
}
