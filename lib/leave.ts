"use client";

import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { isDesktop } from "@/lib/screen";

// Leaving a page: what's in the right-hand panel goes out first, in the
// page's own way, then the next page comes (and plays its own entrance).
//  - Work: the reel sinks back, blurring, as if it drew away.
//  - About: the words lift away, blurring.
//  - Playground / All projects: the cards drop away.
// Only what belongs to the page goes (its panel and an open case study);
// the clock and the "Available" tag stay, as the frame does.
//
// Phones and tablets move sideways instead, as an app's tabs do: the page
// slides off to one side as the next one slides in from the other, by their
// order in the menu, edge to edge: the panel is never empty in between
// (that read as a flash). The old page stays until the new one is there
// (components/panel.tsx calls slideIn); the router has hidden it by then, so
// it's shown again for the length of the slide.
let leaving = false;

const ORDER = ["/work", "/work/all", "/about", "/playground"];
let arrival = 0; // the side the next page comes in from: 1 right, -1 left

/** The side this page slides in from (0: it isn't sliding in). */
export const arriving = () => arrival;

const SLIDE = { duration: 0.5, ease: "power3.out" };
let outgoing: HTMLElement[] = []; // the page being left
let endSlide = () => {}; // cuts a running slide short
let keep: MutationObserver | null = null; // holds the old page in view
let sliding: { page: HTMLElement; at: number } | null = null; // s into the slide

/** Slides the new page in and the old one out with it. */
export function slideIn(page: HTMLElement) {
  const dir = arrival;
  // React may run a page's effects again as it settles: the slide then goes
  // on from where it was, never from the start.
  if (sliding?.page !== page) sliding = { page, at: 0 };
  const slide = sliding;
  const old = outgoing.filter((el) => el !== page && el.isConnected);
  for (const el of old) {
    el.style.setProperty("display", "block", "important");
    gsap.set(el, { autoAlpha: 1 });
  }
  // (the router can hide it once more on the way)
  keep?.disconnect();
  keep = new MutationObserver(() => {
    for (const el of old)
      if (el.style.display === "none")
        el.style.setProperty("display", "block", "important");
  });
  for (const el of old)
    keep.observe(el, { attributes: true, attributeFilter: ["style"] });
  const tl = gsap
    .timeline({
      defaults: SLIDE,
      onUpdate: () => void (slide.at = tl.time()),
      onComplete: () => endSlide(),
    })
    .fromTo(page, { xPercent: 100 * dir }, { xPercent: 0 }, 0);
  if (old.length) tl.fromTo(old, { xPercent: 0 }, { xPercent: -100 * dir }, 0);
  tl.time(slide.at);
  endSlide = () => {
    endSlide = () => {};
    arrival = 0;
    sliding = null;
    outgoing = [];
    keep?.disconnect();
    tl.kill();
    gsap.set(page, { clearProps: "transform" });
    for (const el of old) {
      // Hidden again as the router left it (it shows it when it's back).
      el.style.setProperty("display", "none", "important");
      gsap.set(el, { clearProps: "transform,opacity,visibility" });
    }
  };
}

const mobile = () => !isDesktop();

/** What's on show in the panel (pages the router keeps, hidden, aren't). */
function onShow() {
  const panel = document.querySelector("[data-site-panel]");
  return panel
    ? [...panel.children].filter(
        (el): el is HTMLElement =>
          el.matches("section, [role=dialog]") &&
          (el as HTMLElement).offsetParent !== null,
      )
    : [];
}

function leaveTween(from: string, onDone: () => void) {
  const targets = onShow();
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
    const dir = mobile()
      ? Math.sign(ORDER.indexOf(href) - ORDER.indexOf(from)) || 1
      : 0;
    if (dir) {
      endSlide();
      outgoing = onShow();
      arrival = dir;
      router.push(href);
      gsap.delayedCall(0.3, () => (leaving = false));
      return;
    }
    leaveTween(from, () => {
      router.push(href);
      // The new page takes over; let the next leave start once it's here.
      gsap.delayedCall(0.3, () => (leaving = false));
    });
  };
}
