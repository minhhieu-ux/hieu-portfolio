"use client";

import { useEffect, useRef } from "react";
import { isDesktop } from "@/lib/screen";

// Cursor trail: an invisible grid of small cells covers the screen; as the
// mouse moves, a few cells just behind it light up, hold for a beat, then
// shrink away — a trail of brick-game pixels following the (normal) cursor.
// Lit cells use the brick-game look of the games (frame + core) in the site's
// orange and ink. Mouse / pen only; off with reduced motion and while a game
// is being played (the trail would cover the board), or over something with
// a trail or hover show of its own ([data-no-trail]).

const CELL = 14; // Figma px per cell (scaled by the viewport unit)
const RADIUS = 3.2; // cells round the trail's centre that may light
const CLEAR = 1.6; // cells round the pointer kept empty: the trail follows, never covers
const LAG = 2.2; // cells the lit patch sits behind the pointer
const DENSITY = 0.112; // share of reachable cells lit per grid step moved
const HOLD = 0.22; // s at full
const DECAY = 0.75; // s shrinking away
// Mostly orange, some lighter tints, now and then ink.
const COLORS = ["#fa5620", "#fa5620", "#fa5620", "#ff8a5c", "#ffb08f", "#1a1a1a"];

type Lit = { t: number; color: string };

const unit = () =>
  isDesktop() ? Math.min(window.innerWidth / 1920, window.innerHeight / 1080) : 1;

export function PixelTrail() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

    let cell = CELL;
    let dpr = 1;
    const size = () => {
      dpr = 1; // cells are whole CSS px: a 1× canvas looks the same and costs a quarter
      cell = Math.max(8, Math.round(CELL * unit()));
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      lit.clear();
    };

    const lit = new Map<string, Lit & { i: number; j: number }>();
    let last: { x: number; y: number } | null = null;
    let raf = 0;
    const now = () => performance.now() / 1000;

    const light = (x: number, y: number, dx: number, dy: number) => {
      const len = Math.hypot(dx, dy) || 1;
      // Centre of the patch: behind the pointer, against the direction of travel.
      const cx = x / cell - (dx / len) * LAG;
      const cy = y / cell - (dy / len) * LAG;
      const px = x / cell;
      const py = y / cell;
      const t = now();
      for (let j = Math.floor(cy - RADIUS); j <= Math.ceil(cy + RADIUS); j++) {
        for (let i = Math.floor(cx - RADIUS); i <= Math.ceil(cx + RADIUS); i++) {
          const mx = i + 0.5;
          const my = j + 0.5;
          if (Math.hypot(mx - cx, my - cy) > RADIUS) continue;
          if (Math.hypot(mx - px, my - py) < CLEAR) continue;
          if (Math.random() > DENSITY) continue;
          const key = `${i},${j}`;
          const old = lit.get(key);
          lit.set(key, { i, j, t, color: old && t - old.t < HOLD ? old.color : COLORS[Math.floor(Math.random() * COLORS.length)] });
        }
      }
    };

    const draw = () => {
      raf = 0;
      const t = now();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const [key, c] of lit) {
        const age = t - c.t;
        if (age > HOLD + DECAY) {
          lit.delete(key);
          continue;
        }
        const x = c.i * cell;
        const y = c.j * cell;
        const gap = Math.max(1, Math.round(cell * 0.1));
        const line = Math.max(1, Math.round(cell * 0.12));
        const s = cell - gap * 2;
        ctx.fillStyle = c.color;
        if (age < HOLD) {
          // Frame + core, like a lit brick-game cell.
          ctx.fillRect(x + gap, y + gap, s, line);
          ctx.fillRect(x + gap, y + gap + s - line, s, line);
          ctx.fillRect(x + gap, y + gap, line, s);
          ctx.fillRect(x + gap + s - line, y + gap, line, s);
          const inset = gap + line * 2;
          ctx.fillRect(x + inset, y + inset, cell - inset * 2, cell - inset * 2);
        } else {
          // Decay: only the core, shrinking to nothing in whole-pixel steps.
          const k = 1 - (age - HOLD) / DECAY;
          const core = Math.max(1, Math.round((cell - (gap + line * 2) * 2) * k));
          const o = Math.round((cell - core) / 2);
          ctx.fillRect(x + o, y + o, core, core);
        }
      }
      if (lit.size) raf = requestAnimationFrame(draw);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !fine.matches || calm.matches) return;
      const playing = e.target instanceof Element && e.target.closest('[data-game-status="running"], [data-no-trail]');
      if (playing) {
        last = null;
        return;
      }
      const p = { x: e.clientX, y: e.clientY };
      if (!last) {
        last = p;
        return;
      }
      const dx = p.x - last.x;
      const dy = p.y - last.y;
      // Light once per grid cell travelled, so slow and fast moves leave the
      // same density of trail.
      const steps = Math.floor(Math.hypot(dx, dy) / cell);
      if (!steps) return;
      for (let s = 1; s <= steps; s++) light(last.x + (dx * s) / steps, last.y + (dy * s) / steps, dx, dy);
      last = p;
      kick();
    };
    const onLeave = () => {
      last = null;
    };

    size();
    window.addEventListener("resize", size);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-50 size-full [@media(hover:none)]:hidden" />;
}
