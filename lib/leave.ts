"use client";

import { useRouter } from "next/navigation";
import { type MouseEvent, useEffect, useSyncExternalStore } from "react";
import { buddy } from "@/lib/buddy";
import { gsap, MOTION_OK, ScrollTrigger } from "@/lib/gsap";
import { isDesktop, isLite } from "@/lib/screen";
import { pageNow } from "@/lib/study-url";

// Leaving a page: what's in the right-hand panel goes out first, in the
// page's own way, then the next page comes (and plays its own entrance).
//  - Work: the reel sinks back, blurring, as if it drew away.
//  - About: the words lift away, blurring.
//  - Gallery / All projects: the cards drop away.
// Only what belongs to the page goes (its panel and an open case study);
// the clock and the "Available" tag stay, as the frame does.
//
// Phones and tablets: the page draws back and Hiếu stands there for a moment,
// changing from what he does on that page to what he does on the next, which
// then comes up from the foot and throws him out (components/mobile-buddy.tsx).
// Where he isn't ready (or can't be), they move sideways, as an app's tabs do, by their
// order in the menu, in three steps so that no step fights another for the
// phone's time:
//  1. the tap is answered at once: the page draws back a little (recede),
//     and only then is the next one asked for;
//  2. the next page is built and painted out of sight, beside the panel,
//     while the old one rests: the slow frames fall where nothing moves;
//  3. once frames come quickly again, the two slide across together and the
//     new one grows to its size.
// The panel is never empty in between (that read as a flash). Only transform
// and opacity move, and what a page does on its own (entrances, the Gallery's
// drift) waits or is skipped: ask arriving(). The router has hidden the old
// page by step 2, so it's shown again until the slide is over.
let leaving = false;

// Where a click is taking us, from the click until the page is there: what
// stays in place meanwhile (the figure in the sidebar) sets off at once.
let bound: string | null = null;
const boundFor = new Set<() => void>();
let left = false;
/** Whether a page has been left for another since the site was opened. */
export const hasLeft = () => left;
const head = (href: string | null) => {
  if (href) left = true;
  if (href === bound) return;
  bound = href;
  boundFor.forEach((l) => l());
};
const onBound = (l: () => void) => {
  boundFor.add(l);
  return () => void boundFor.delete(l);
};

/** The page we're on our way to, or null. `page`: the one on show. */
export function useBound(page: string) {
  const to = useSyncExternalStore(
    onBound,
    () => bound,
    () => null,
  );
  useEffect(() => head(null), [page]); // (there)
  return to;
}

const ORDER = ["/", "/all", "/about", "/gallery"];
let arrival = 0; // the side the next page comes in from: 1 right, -1 left

/** The side this page slides in from (0: it isn't sliding in). */
export const arriving = () => arrival;

const AWAY = { scale: 0.94, autoAlpha: 0.75 }; // drawn back
const RECEDE = { duration: 0.24, ease: "power2.out" };
const SLIDE = { duration: 0.55, ease: "power2.inOut" };
const CALM = 40; // ms: a frame this quick means the page is built
const PATIENCE = 600; // ms: the longest the slide waits for one
// ms from the click he has to himself: into the next scene (0.75 s) and once
// through its movement, a wave or a throw, before the page reaches him
const MEET = 1400;
const RISE = { duration: 1.1, ease: "power2.inOut" };
let guide: ReturnType<typeof buddy.guide> = null; // Hiếu, if he's taking us
let clicked = 0;
let outgoing: HTMLElement[] = []; // the page being left
let endSlide = () => {}; // cuts a running slide short
let slides = 0; // counts them, to know the latest
let sliding: { page: HTMLElement; at: number } | null = null; // s into the slide

// Its own layer, with the card's corners, only while it moves.
const LAYER = { willChange: "transform,opacity", borderRadius: 8 };
const LOOSE = "transform,opacity,visibility,willChange,borderRadius";

/** Step 1: the page on show draws back, then `go`. */
function recede(dir: number, go: () => void) {
  endSlide();
  arrival = dir;
  outgoing = onShow();
  clicked = performance.now();
  // An open case study goes alone: the list and the cover under it would show
  // through as it fades (both are set right when the page comes back).
  const study = outgoing.find((el) => el.matches("[role=dialog]"));
  if (study) {
    for (const el of study.parentElement?.children ?? [])
      // (the panel's own corners stay)
      if (
        el !== study &&
        !el.matches("[data-corner]") &&
        (el as HTMLElement).offsetParent
      )
        gsap.set(el, { visibility: "hidden" });
    outgoing = [study];
  }
  // A slow frame holds the motion up instead of jumping over it.
  gsap.ticker.lagSmoothing(100, 33);
  if (!outgoing.length) return go();
  gsap.set(outgoing, LAYER);
  gsap.to(outgoing, {
    ...AWAY,
    ...(guide && { autoAlpha: 0 }),
    ...RECEDE,
    overwrite: true,
    onComplete: go,
    onInterrupt: go, // (a study closing just then takes the tween over)
  });
}

/** Steps 2 and 3: called as the new page mounts. Returns its cleanup. */
export function slideIn(page: HTMLElement) {
  // The page just left, back again mid-slide (the browser's back button):
  // the slide is off, it's simply there.
  if (outgoing.includes(page)) {
    outgoing = outgoing.filter((el) => el !== page);
    endSlide();
    gsap.set(page, { clearProps: LOOSE });
    gsap.set(page, { autoAlpha: 1 });
    return;
  }
  const dir = arrival;
  const mine = ++slides;
  // React may run a page's effects again as it settles: the slide then goes
  // on from where it was, never from the start.
  if (sliding?.page !== page) sliding = { page, at: 0 };
  const slide = sliding;
  const him = guide;
  // (with him, the old page is gone already)
  const old = him ? [] : outgoing.filter((el) => el !== page && el.isConnected);
  const show = () => {
    for (const el of old)
      if (el.style.display !== "block")
        el.style.setProperty("display", "block", "important");
  };
  show();
  // (the router can hide it once more on the way)
  const keep = new MutationObserver(show);
  for (const el of old)
    keep.observe(el, { attributes: true, attributeFilter: ["style"] });

  gsap.set([page, ...old], LAYER);
  const tl = gsap.timeline({
    paused: true,
    defaults: SLIDE,
    onUpdate: () => {
      slide.at = tl.time();
      him?.carry(edge + Number(gsap.getProperty(page, "y")));
    },
    onComplete: () => end(),
  });
  let edge = 0; // the panel's, px from the screen's top
  if (him)
    tl.fromTo(
      page,
      { y: page.clientHeight, scale: 1, autoAlpha: 1 },
      { y: 0, ...RISE },
      0,
    );
  else
    tl.fromTo(
      page,
      { xPercent: 100 * dir, ...AWAY },
      { xPercent: 0, scale: 1, autoAlpha: 1 },
      0,
    );
  if (old.length)
    tl.fromTo(old, { xPercent: 0, ...AWAY }, { xPercent: -100 * dir }, 0);
  tl.time(slide.at);

  // Off once two frames in a row come quickly.
  // (by the clock: GSAP's own delta is smoothed)
  const from = performance.now();
  let last = from;
  let quick = 0;
  const wait = () => {
    const now = performance.now();
    quick = now - last < CALM ? quick + 1 : 0;
    last = now;
    if (him && now - clicked < MEET) return;
    if (quick < 2 && now - from < PATIENCE) return;
    gsap.ticker.remove(wait);
    off();
  };
  const off = () => {
    edge = page.parentElement?.getBoundingClientRect().top ?? 0;
    tl.play();
  };
  if (slide.at) off();
  else gsap.ticker.add(wait);

  const end = () => {
    if (endSlide === end) endSlide = () => {};
    gsap.ticker.remove(wait);
    gsap.ticker.lagSmoothing(500, 33); // (GSAP's own)
    const gone = old.filter((el) => outgoing.includes(el));
    if (him) {
      him.go();
      for (const el of outgoing)
        if (el !== page) gsap.set(el, { clearProps: LOOSE });
    }
    arrival = 0;
    sliding = null;
    outgoing = [];
    keep.disconnect();
    tl.kill();
    gsap.set(page, { clearProps: "transform,willChange,borderRadius" });
    gsap.set(page, { autoAlpha: 1 });
    for (const el of gone) {
      // Hidden again as the router left it (it shows it when it's back).
      el.style.setProperty("display", "none", "important");
      gsap.set(el, { clearProps: LOOSE });
    }
    ScrollTrigger.refresh(true); // (the page measured itself while drawn back)
  };
  endSlide = end;

  return () => {
    gsap.ticker.remove(wait);
    tl.pause();
    keep.disconnect();
    // Not taken up again (left by the browser's back button): tidy up.
    window.setTimeout(() => {
      if (mine === slides && endSlide === end) end();
    });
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
    from === "/"
      ? { scale: 0.94, filter: "blur(10px)" }
      : from === "/about"
        ? { y: -40 * u, filter: "blur(8px)" }
        : { y: 60 * u };
  gsap.to(targets, {
    ...look,
    ...(isLite() && { filter: "none" }),
    autoAlpha: 0,
    duration: 0.45,
    ease: "power3.in",
    overwrite: true,
    onComplete: onDone,
    onInterrupt: onDone,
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
    const from = pageNow();
    if (from === href) return;
    head(href);
    if (!window.matchMedia(MOTION_OK).matches) return router.push(href);
    leaving = true;
    router.prefetch(href);
    const dir = mobile()
      ? Math.sign(ORDER.indexOf(href) - ORDER.indexOf(from)) || 1
      : 0;
    if (dir) {
      endSlide(); // (a second tap on the way: that trip is over first)
      guide = buddy.guide();
      guide?.come(href);
      return recede(dir, () => {
        router.push(href);
        gsap.delayedCall(0.3, () => (leaving = false));
      });
    }
    leaveTween(from, () => {
      router.push(href);
      // The new page takes over; let the next leave start once it's here.
      gsap.delayedCall(0.3, () => (leaving = false));
    });
  };
}
