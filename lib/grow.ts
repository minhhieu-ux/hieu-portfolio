// A cover opening out to the panel (Work, All projects), and back. It takes
// its final size at once and gets there by transforms alone: no layout and
// no re-drawn picture on the way, so phones keep up.

export type Box = { x: number; y: number; w: number; h: number };

/** Shows `frame` (laid out at 0,0, `full` in size, clipping) as if it were
 *  at `at`; `inner`, centred in it, is laid out as its whole picture
 *  (`ratio` = width / height) covering `full`, uncropped (the frame crops
 *  it: less of it on the way than at the end), and keeps its shape.
 *  `whole`: a logo on a flat colour fits inside instead, never cropped (the
 *  frame behind it is that colour).
 *  `ungrow` puts `inner` back. Returns the frame's two scales. */
export function grow(
  frame: HTMLElement,
  inner: HTMLElement | null,
  full: { w: number; h: number },
  at: Box,
  ratio: number,
  zoom = 1,
  whole = false,
) {
  const sx = Math.max(at.w / full.w, 0.001);
  const sy = Math.max(at.h / full.h, 0.001);
  const dx = at.x + at.w / 2 - full.w / 2;
  const dy = at.y + at.h / 2 - full.h / 2;
  const wide = (w: number, h: number) =>
    (whole ? Math.min : Math.max)(w, h * ratio);
  const s = (wide(at.w, at.h) / wide(full.w, full.h)) * zoom;
  const transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${sx.toFixed(5)}, ${sy.toFixed(5)})`;
  frame.style.transform = transform;
  const pic = `scale(${(s / sx).toFixed(5)}, ${(s / sy).toFixed(5)})`;
  if (inner) {
    const w = wide(full.w, full.h);
    const h = w / ratio;
    const st = inner.style;
    const width = `${w.toFixed(2)}px`;
    const height = `${h.toFixed(2)}px`;
    if (st.width !== width || st.height !== height) {
      st.right = st.bottom = "auto";
      st.left = `${((full.w - w) / 2).toFixed(2)}px`;
      st.top = `${((full.h - h) / 2).toFixed(2)}px`;
      st.width = width;
      st.height = height;
      st.maxWidth = "none";
    }
    st.transform = pic;
  }
  return { sx, sy, transform, pic };
}

export function ungrow(inner: HTMLElement | null) {
  if (!inner) return;
  const st = inner.style;
  st.left = st.top = st.right = st.bottom = "";
  st.width = st.height = st.maxWidth = "";
}

/** A picture's width / height (16:10 until it's known). */
export const ratioOf = (img: HTMLImageElement | null | undefined) =>
  img?.naturalWidth ? img.naturalWidth / img.naturalHeight : 1.6;

/** Whether a cover shows whole (`coverFit` in lib/work.ts). */
export const isWhole = (img: HTMLImageElement | null | undefined) =>
  img?.style.objectFit === "contain";

/** Phones: the room the tab bar will give the panel once it folds away
 *  under a case study (0 when it already has, or there's none). A cover
 *  opens to the height the panel is about to have: it never has to grow
 *  again once it's there. */
export function tabsRoom() {
  const tabs = document.querySelector<HTMLElement>("[data-tabs]");
  if (!tabs || tabs.dataset.folded !== undefined || !tabs.offsetHeight)
    return 0;
  return tabs.offsetHeight + 6; // and the gap over it
}
