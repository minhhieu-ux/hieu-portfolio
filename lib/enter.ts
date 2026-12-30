// Entrances on phones and tablets. The browser says when something comes into
// view and runs its way in by itself, off the page's own thread: neither ever
// waits for a script, nor holds up the scroll under it.

type Way = {
  /** How each starts out: it comes from there to where it belongs. */
  from: Keyframe;
  duration: number; // ms
  easing: string;
  /** ms between those that come in together. */
  apart: number;
  /** The one whose coming into view brings them all in; else each its own. */
  with?: Element | null;
  /** As one sets out. */
  onEnter?: (el: HTMLElement) => void;
};

/** Holds them back (see-through, not hidden: the Tab key finds them) until
 *  they come into `root`'s view. Returns how to undo it. */
export function enter(root: HTMLElement, els: HTMLElement[], way: Way) {
  if (!els.length) return () => {};
  // (a trace, not none: drawn, its picture unpacked, before it's seen)
  for (const el of els) el.style.opacity = "0.01";
  const running: Animation[] = [];
  const go = (coming: HTMLElement[]) =>
    coming.forEach((el, i) => {
      way.onEnter?.(el);
      el.style.opacity = "";
      running.push(
        el.animate([{ ...way.from, opacity: 0.01 }, {}], {
          duration: way.duration,
          easing: way.easing,
          delay: i * way.apart,
          fill: "backwards",
        }),
      );
    });
  const io = new IntersectionObserver(
    (es) => {
      const seen = es.filter((e) => e.isIntersecting).map((e) => e.target);
      if (!seen.length) return;
      if (way.with) {
        io.disconnect();
        return go(els);
      }
      seen.forEach((el) => io.unobserve(el));
      go(seen as HTMLElement[]);
    },
    { root, rootMargin: "0px 0px -4% 0px" },
  );
  for (const el of way.with ? [way.with] : els) io.observe(el);
  return () => {
    io.disconnect();
    running.forEach((a) => a.cancel());
    for (const el of els) el.style.opacity = "";
  };
}

/** Pictures fetched and unpacked a screen or two before `els` come into
 *  `root`'s view: done as they come in, that holds the scroll up. Returns how
 *  to stop. */
export function ahead(root: HTMLElement, els: HTMLElement[]) {
  const io = new IntersectionObserver(
    (es) => {
      for (const e of es) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const img = e.target.querySelector("img");
        if (!img) continue;
        img.loading = "eager";
        img.decode().catch(() => {});
      }
    },
    { root, rootMargin: "0px 0px 200% 0px" },
  );
  for (const el of els) io.observe(el);
  return () => io.disconnect();
}
