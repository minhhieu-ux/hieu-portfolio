"use client";

import { useEffect, type RefObject } from "react";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { isDesktop } from "@/lib/screen";

// Smooth scrolling under a finger, on phones and tablets (as Lenis does it):
// the page follows the finger with a little give and, let go, glides to a
// stop instead of the browser's own shorter flick. One vertical scroller at
// a time; sideways swipes, pinches, scrollers inside the page (a website
// mockup) and drags the page handles itself keep working as they are. With
// reduced motion, or no script, the browser scrolls.

const FOLLOW = 20; // 1/s: how closely the page keeps up with the finger
const GLIDE = 2.6; // 1/s: how fast the glide dies away (smaller = longer)
const FASTEST = 5000; // px/s
const FLICK = 60; // px/s: slower than this isn't a flick
const STALE = 80; // ms: the finger rested before it let go

const scrolls = (el: Element) =>
  /auto|scroll/.test(getComputedStyle(el).overflowY) &&
  el.scrollHeight > el.clientHeight + 1;

/** `key`: set it up again when this changes, after the scroller's own touch
 *  listeners have been (they come first, and may keep a drag to themselves). */
export function useSmoothTouch(
  ref: RefObject<HTMLElement | null>,
  key?: unknown,
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let at = 0; // where the page is, to a fraction of a pixel
    let to = 0; // where it's going
    let wrote = 0; // the last place set here (anything else moved it: let go)
    let rate = FOLLOW;
    let running = false;
    let finger: { id: number; x: number; y: number } | null = null;
    let ours: boolean | null = null; // this swipe's: null until it has a way
    let speed = 0;
    let moved = 0; // when the finger last moved
    let caught = false; // this touch stopped a glide: it isn't a tap

    const end = () => el.scrollHeight - el.clientHeight;
    const stop = () => {
      running = false;
      gsap.ticker.remove(tick);
    };
    const tick = (_: number, ms: number) => {
      if (Math.abs(el.scrollTop - wrote) > 2) return stop();
      to = Math.min(Math.max(to, 0), end());
      at += (to - at) * (1 - Math.exp((-Math.min(ms, 50) / 1000) * rate));
      const there = Math.abs(to - at) < 0.4;
      if (there) at = to;
      el.scrollTop = at;
      wrote = el.scrollTop;
      if (there && !finger) stop();
    };
    const run = () => {
      if (running) return;
      running = true;
      at = to = wrote = el.scrollTop;
      gsap.ticker.add(tick);
    };

    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      caught = running && Math.abs(to - at) > 4 && !finger;
      if (running) stop();
      ours = null;
      speed = 0;
      finger =
        e.touches.length === 1 &&
        !isDesktop() &&
        window.matchMedia(MOTION_OK).matches
          ? { id: t.identifier, x: t.clientX, y: t.clientY }
          : null; // (two fingers: a pinch)
    };
    const onMove = (e: TouchEvent) => {
      const t = [...e.touches].find((t) => t.identifier === finger?.id);
      if (!finger || !t || ours === false) return;
      const dx = t.clientX - finger.x;
      const dy = t.clientY - finger.y;
      if (ours === null) {
        if (!dx && !dy) return;
        let inner = e.target instanceof Element ? e.target : null;
        while (inner && inner !== el && !scrolls(inner))
          inner = inner.parentElement;
        ours =
          e.cancelable &&
          Math.abs(dy) >= Math.abs(dx) &&
          inner === el &&
          scrolls(el);
        if (!ours) return;
        run();
      }
      const taken = e.defaultPrevented; // the page has its own use for it
      if (e.cancelable) e.preventDefault();
      const dt = Math.max(1, e.timeStamp - moved) / 1000;
      moved = e.timeStamp;
      finger.x = t.clientX;
      finger.y = t.clientY;
      if (taken) return;
      if (dt < 0.1) speed = speed * 0.5 + (-dy / dt) * 0.5;
      run();
      rate = FOLLOW;
      to = Math.min(Math.max(to - dy, 0), end());
    };
    const onEnd = (e: TouchEvent) => {
      if (!finger || [...e.touches].some((t) => t.identifier === finger?.id))
        return;
      finger = null;
      if (!ours) return;
      const v = Math.min(Math.max(speed, -FASTEST), FASTEST);
      if (e.timeStamp - moved > STALE || Math.abs(v) < FLICK) return;
      // Eased towards where a speed v dies away to: it sets off at v.
      rate = GLIDE;
      to = Math.min(Math.max(at + v / GLIDE, 0), end());
    };
    const onClick = (e: MouseEvent) => {
      if (!caught) return;
      caught = false;
      e.preventDefault();
      e.stopPropagation();
    };

    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd, { passive: true });
    el.addEventListener("touchcancel", onEnd, { passive: true });
    el.addEventListener("click", onClick, true);
    return () => {
      stop();
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
      el.removeEventListener("click", onClick, true);
    };
  }, [ref, key]);
}
