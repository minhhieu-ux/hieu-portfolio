import { MOTION_OK } from "@/lib/gsap";

// Parallax: a picture slides through its frame as the page scrolls. Three
// places only: the cover at the top of a case study, the cards of the projects
// on phones and tablets, and the case study's pictures it's switched on for in
// the studio (`parallax`). CSS alone (.drift, globals.css): the browser ties it
// to the scroll itself, off the page's own thread.

/** How much of a case study's picture is out of its frame, as a share of the
 *  frame's height (twice --drift in globals.css). */
export const SPARE = 0.15;

/** How a cover sits in its card just now: how much larger than the card its
 *  picture is, and how far down it has slid, px. */
export function driftOf(cover: HTMLElement) {
  const el = cover.querySelector<HTMLElement>(".drift");
  if (!el || !cover.offsetWidth) return { zoom: 1, drift: 0 };
  // (hovered, the picture is a little larger still)
  const img = el.querySelector("img");
  const more = img ? parseFloat(getComputedStyle(img).scale) || 1 : 1;
  return {
    zoom: (el.offsetWidth / cover.offsetWidth) * more,
    drift: slidOf(el),
  };
}

/** How far down an element has slid, px. */
export const slidOf = (el: Element | null | undefined) =>
  el ? new DOMMatrix(getComputedStyle(el).transform).m42 : 0;

/** For browsers that can't tie an animation to the scroll: the same
 *  animations, stopped, are moved along by hand. Returns how to undo it. */
export function driftBy(scroller: HTMLElement | null | undefined) {
  if (
    !scroller ||
    CSS.supports("animation-timeline: view()") ||
    !matchMedia(MOTION_OK).matches
  )
    return () => {};
  let asked = 0;
  const place = () => {
    asked = 0;
    const H = scroller.clientHeight;
    const top = scroller.getBoundingClientRect().top;
    const all = [...scroller.querySelectorAll<HTMLElement>("[class*=drift]")];
    const at = all.map((el) => el.parentElement!.getBoundingClientRect());
    all.forEach((el, i) => {
      const r = at[i];
      const y = r.top - top;
      if (!r.height || y > H * 1.2 || y + r.height < -H * 0.2) return;
      const p = el.classList.contains("drift-out")
        ? -y / r.height
        : (H - y) / (H + r.height);
      const [a] = el.getAnimations();
      if (a) a.currentTime = Math.min(1, Math.max(0, p)) * 1000;
    });
  };
  const ask = () => {
    if (!asked) asked = requestAnimationFrame(place);
  };
  place();
  const ro = new ResizeObserver(ask);
  ro.observe(scroller);
  scroller.addEventListener("scroll", ask, { passive: true });
  return () => {
    cancelAnimationFrame(asked);
    ro.disconnect();
    scroller.removeEventListener("scroll", ask);
  };
}
