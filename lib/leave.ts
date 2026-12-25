"use client";

import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { gsap, MOTION_OK } from "@/lib/gsap";

// Leaving a page: what's in the right-hand panel goes out first, in the
// page's own way, then the next page comes (and plays its own entrance).
//  - Work: the reel sinks back, blurring, as if it drew away.
//  - About: the words lift away, blurring.
//  - Playground / All projects: the cards drop away.
// Only what belongs to the page goes (its panel and an open case study);
// the clock and the "Available" tag stay, as the frame does.
let leaving = false;

function leaveTween(from: string, onDone: () => void) {
  const panel = document.querySelector("[data-site-panel]");
  const targets = panel
    ? [...panel.children].filter(
        // (pages the router keeps, hidden, aren't leaving)
        (el) =>
          el.matches("section, [role=dialog]") &&
          (el as HTMLElement).offsetParent !== null,
      )
    : [];
  if (!targets.length) return onDone();
  const u =
    parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue("--u"),
    ) || 1;
  const look =
    from === "/work"
      ? { scale: 0.94, filter: "blur(10px)" }
      : from === "/about"
        ? { y: -40 * u, filter: "blur(8px)" }
        : { y: 60 * u };
  gsap.to(targets, {
    ...look,
    autoAlpha: 0,
    duration: 0.45,
    ease: "power3.in",
    overwrite: true,
    onComplete: onDone,
  });
}

/** A click handler for links between pages: plays the way out, then goes. */
export function useLeave() {
  const router = useRouter();
  return (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    // New tab / window, or a click that isn't a plain one: the link's own.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    if (leaving) return;
    const from = window.location.pathname;
    if (from === href) return;
    if (!window.matchMedia(MOTION_OK).matches) return router.push(href);
    leaving = true;
    router.prefetch(href);
    leaveTween(from, () => {
      router.push(href);
      // The new page takes over; let the next leave start once it's here.
      gsap.delayedCall(0.3, () => (leaving = false));
    });
  };
}
