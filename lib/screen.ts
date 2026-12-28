// Which shell the screen gets. Desktop (the sidebar beside the panel): from
// 1024 wide when it's wider than tall, or from 1280 whatever its shape.
// Everything else — phones, and tablets held upright however large — stacks:
// the header on top, the page, the menu at the foot. The same condition is
// the `lg` / `max-lg` variants and --u in app/globals.css: change all three
// together.
export const DESKTOP =
  "(min-width: 1024px) and (orientation: landscape), (min-width: 1280px)";

export const isDesktop = () => window.matchMedia(DESKTOP).matches;

/** Safari and Edge (marked in app/layout.tsx): no blur while things move,
 *  and a plain white search bar. In CSS: `.lite`. */
export const isLite = () => document.documentElement.classList.contains("lite");
