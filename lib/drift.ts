import { MOTION_OK } from "@/lib/gsap";
import { isDesktop } from "@/lib/screen";

// Parallax: a picture slides through its frame as the page scrolls. On desktop
// only, and in two places: the cover at the top of a case study, and the case
// study's pictures it's switched on for in the studio (`parallax`). CSS alone
// (.drift-tall, .drift-out, globals.css): the browser ties it to the scroll
// itself, off the page's own thread.

/** How much of a case study's picture is out of its frame, as a share of the
 *  frame's height (the height of .drift-tall in globals.css). */
export const SPARE = 0.15;

/** For browsers that can't tie an animation to the scroll: the same
 *  animations, stopped, are moved along by hand. Returns how to undo it. */
export function driftBy(scroller: HTMLElement | null | undefined) {
  if (
    !scroller ||
    !isDesktop() ||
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
