/** Tells when an element comes on screen and when it leaves it, so what
 *  moves in it can stop while nobody sees it. Returns the clean-up. */
export function onScreen(el: Element, tell: (seen: boolean) => void) {
  const io = new IntersectionObserver((all) =>
    tell(all[all.length - 1].isIntersecting),
  );
  io.observe(el);
  return () => io.disconnect();
}
