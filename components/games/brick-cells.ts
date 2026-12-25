// Shared look for the handheld-style grid games (falling blocks, snake):
// every cell is a square frame with a solid core, like the dot-matrix
// screens of old brick-game handhelds, drawn in the site's ink on the card.
// Empty cells show faintly, so the grid reads even when the field is empty.

export const INK = "#1a1a1a";
export const ACCENT = "#fa5620";
export const GHOST = "rgba(26, 26, 26, 0.07)";

/** Figma px → CSS px for a card of width W (the card is 480 wide in Figma). */
export const unitOf = (W: number) => W / 480;

/** One cell at (x, y), size c (CSS px), in `color`. */
export function drawCell(ctx: CanvasRenderingContext2D, x: number, y: number, c: number, color: string) {
  const gap = Math.max(1, Math.round(c * 0.08)); // space between neighbours
  const line = Math.max(1, Math.round(c * 0.11)); // frame weight
  const x0 = Math.round(x) + gap;
  const y0 = Math.round(y) + gap;
  const s = Math.round(c) - gap * 2;
  if (s <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(x0, y0, s, line);
  ctx.fillRect(x0, y0 + s - line, s, line);
  ctx.fillRect(x0, y0, line, s);
  ctx.fillRect(x0 + s - line, y0, line, s);
  const inset = line * 2;
  if (s - inset * 2 > 0) ctx.fillRect(x0 + inset, y0 + inset, s - inset * 2, s - inset * 2);
}

/** Lay a cols-wide grid over the whole card: small margins, starting just
 *  under the logo and the score (the hint line floats over the grid). Pass rows to keep a running game's height; leave it out to fill
 *  the card. Returns the cell size and the grid's top-left (CSS px). */
export function fitGrid(W: number, H: number, cols: number, rows?: number) {
  const u = unitOf(W);
  const side = 12 * u;
  const top = 76 * u;
  // Never below 1 px: a card measured at 0 (mid-layout) must not make
  // an endless grid.
  let c = Math.max(1, Math.floor((W - side * 2) / cols));
  const margin = () => (W - cols * c) / 2; // left = right = bottom
  if (rows) c = Math.max(1, Math.min(c, Math.floor((H - top - margin()) / rows)));
  const r = rows ?? Math.min(60, Math.max(8, Math.floor((H - top - margin()) / c)));
  const m = margin();
  return {
    u,
    c,
    rows: r,
    x: Math.round(m),
    // Sits on the bottom, as far from it as from the sides; the spare
    // height goes to the gap under the score.
    y: Math.round(H - m - r * c),
  };
}
