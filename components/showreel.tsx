"use client";

import Image from "next/image";
import { type MouseEvent, useEffect, useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { arriving } from "@/lib/leave";
import { whenLoaded } from "@/lib/preload";
import { Fading, Live, liveTimeline } from "@/components/live-shot";
import { showreel, type Shot } from "@/lib/shots";
import { isDesktop } from "@/lib/screen";

// Gallery showreel: Dribbble shots in three columns drifting slowly, alternate
// columns in opposite directions, each column an endless loop.
// - Scroll (wheel / trackpad; drag on touch screens): neighbouring columns
//   run opposite ways (the left one up, the next one down), at the same
//   speed. A finger always takes the column it's on along with it.
// - Hover a column: it eases to a stop and the card zooms a touch. No
//   hover tick here (it would be constant noise).
// - Click a card: it opens to two columns wide and two cards tall (the 4:3
//   shot ratio). Its column makes room below it; in the column it grows over,
//   the cards part round it and the one or two it covers fade away. Scrolling
//   still works while it's open. Click it again (or Esc) to close it, or
//   click another card to open that one instead.
// - Four dashboards are live: figures count up and charts draw in (on a
//   timer while in view, as a dashboard flips theme, and when opened); the
//   other shots stay still.
// - One app screen fades: all its content goes, then comes back piece by
//   piece (on the same timer, when hovered, and when opened).
// - Six cards are screen recordings, one a film of a logo being made: they play, silent, only while in view.
// - Dashboards drawn in both themes slide between Light and Dark: the other theme wipes over in a circle growing from the
//   cursor (from the dark-mode switch corner when it runs on its own),
//   every few seconds and when hovered.
// Cards are placed by script (transforms), not by CSS layout: each column is
// a ring of slots; an open card takes two slots in both of its columns, so
// both rings keep the same length and loop together while scrolling.
// Reduced motion: no drift, no auto flips; opening is instant.

const GAP = 4; // px between cards, as on All projects (none round the edge: the cards run to the panel's sides)
const DRIFT = 16; // Figma px per second, every column
const SCROLL = 0.8; // scroll speed, the same for every column (every other one goes the other way)
const WHEEL = 2.5; // px/s of push per px of wheel (moves about 1.1× the wheel distance)
const FOLLOW = 20; // 1/s: how closely the wall keeps up with a finger (as lib/smooth-touch.ts)
const RATIO = 3 / 4; // every shot is 4:3
const FADE = 0; // share of the height kept clear at the top and bottom (no fade)
const CAPTION = 72; // Figma px kept clear at the top for the caption
const TWO_COLUMNS_BELOW = 720; // CSS px: narrower showreels get two columns
const OPEN_TIME = 0.9; // s
const CLOSE_TIME = 0.75; // s
const FLIP_EVERY = 5.5; // s between automatic flips of one card
const FLIP_TIME = 1; // s
const FLIP_FROM = [0.15, 0.72]; // share of the card: where the auto wipe starts
const LIVE_EVERY = 7; // s between replays of a live dashboard

const unit = () =>
  isDesktop()
    ? Math.min(window.innerWidth / 1920, window.innerHeight / 1080)
    : 1;

function ShotCard({
  shot,
  index,
  open,
  onToggle,
}: {
  shot: Shot;
  index: number;
  open: boolean;
  onToggle: (index: number, e: MouseEvent<HTMLButtonElement>) => void;
}) {
  const face =
    "@container absolute inset-0 overflow-clip rounded-card bg-[#e4e4e4]";
  // Ask for a bigger file once the card is opened.
  const sizes = open
    ? "(min-width: 1024px) and (orientation: landscape) 50vw, 100vw"
    : "(min-width: 1024px) and (orientation: landscape) 25vw, 50vw";
  // Hover zoom: on a wrapper, so a live layer zooms with its shot.
  const zoom = open
    ? ""
    : "transition-transform duration-1000 ease-[cubic-bezier(.2,.7,.2,1)] motion-safe:group-hover:scale-105";
  return (
    <button
      type="button"
      data-reel={index}
      aria-expanded={open}
      aria-label={`${shot.title}${shot.faces ? " (light and dark)" : ""}`}
      onClick={(e) => onToggle(index, e)}
      className="group absolute top-0 left-0 block cursor-pointer rounded-card will-change-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <span data-inner className="absolute inset-0 block">
        {shot.back ? (
          <span data-flip className="absolute inset-0 block">
            <span data-face={0} className={face}>
              <Image
                src={shot.image}
                alt=""
                fill
                sizes={sizes}
                preload={index < 3}
                className="object-cover"
              />
              {shot.motion && <Live m={shot.motion} face={0} />}
            </span>
            <span
              data-face={1}
              className={face}
              style={{ clipPath: "circle(0px at 0px 0px)" }}
            >
              <Image
                src={shot.back}
                alt=""
                fill
                sizes={sizes}
                className="object-cover"
              />
              {shot.backMotion && <Live m={shot.backMotion} face={1} />}
            </span>
          </span>
        ) : shot.video ? (
          <span className={face} style={{ background: shot.video.bg }}>
            <span
              className={`absolute block overflow-clip ${shot.video.full ? "inset-0" : "inset-x-[6%] top-1/2 aspect-[1280/746] -translate-y-1/2 rounded-[1.6cqw]"} ${zoom}`}
            >
              <Image
                src={shot.image}
                alt=""
                fill
                sizes={sizes}
                className="object-cover"
              />
              {/* No file until the card first comes into view (see
                  "recordings" below); then it fades in over its still. */}
              <video
                data-video={shot.video.file}
                muted
                loop
                playsInline
                preload="none"
                disablePictureInPicture
                tabIndex={-1}
                aria-hidden
                data-full={shot.video.full}
                className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-300"
              />
            </span>
          </span>
        ) : (
          <span className={face}>
            <span className={`absolute inset-0 block ${zoom}`}>
              <Image
                src={shot.image}
                alt=""
                fill
                sizes={sizes}
                preload={index < 3}
                className="object-cover"
              />
              {shot.motion && <Live m={shot.motion} face={0} />}
              {shot.fade && <Fading f={shot.fade} />}
            </span>
          </span>
        )}
      </span>
    </button>
  );
}

type Rect = { x: number; y: number; w: number; h: number; o: number };
type Card = {
  el: HTMLElement;
  col: number;
  k: number; // place in its column
  last: { t: string; w: number; h: number; o: number; z: number };
  away?: boolean; // resting out of sight (phones and tablets)
};
type Column = {
  n: number;
  off: number;
  speed: { m: number };
  dir: number;
  par: number;
};
// The open card and where everything else in its two columns goes.
type Open = {
  e: number; // the open card
  c: number; // its column
  nb: number; // the column it grows over
  y: number; // its top
  slot: Map<number, number>; // other cards of both columns → slots below its top
  dropped: Set<number>; // cards of the neighbour column it covers (hidden)
};
// A glide from what's on screen to a new layout.
type Move = {
  from: Rect[];
  to: Rect[];
  p: { v: number };
  featured: Set<number>;
  tween: gsap.core.Tween | null;
};

export function Showreel() {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const focusRef = useRef<(i: number | null) => void>(() => {});
  const openRef = useRef<number | null>(null);
  const sideRef = useRef<-1 | 1>(1); // which way a middle-column card grows

  useEffect(() => {
    openRef.current = open;
    focusRef.current(open);
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Same card: close. Another card: open that one (the other closes).
  const toggle = (i: number, e: MouseEvent<HTMLButtonElement>) => {
    // Grow toward the half that was clicked (keyboard: to the right).
    const r = e.currentTarget.getBoundingClientRect();
    sideRef.current = e.clientX && e.clientX < r.left + r.width / 2 ? -1 : 1;
    setOpen((o) => (o === i ? null : i));
  };

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const els = gsap.utils.toArray<HTMLElement>("[data-reel]", root);
      const N = els.length;
      const calm = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const { wrap, clamp } = gsap.utils;

      // ── geometry ────────────────────────────────────────────────
      let W = 0;
      let H = 0;
      let u = 1;
      let g = GAP;
      let C = 0; // columns
      let colW = 0;
      let h = 0; // card height
      let step = 0; // card + gap
      let cards: Card[] = [];
      let cols: Column[] = [];
      let O: Open | null = null;
      let move: Move | null = null;
      const shown: Rect[] = els.map(() => ({ x: 0, y: 0, w: 0, h: 0, o: 1 }));

      const baseX = (c: number) => c * (colW + g);
      // A column's loop: slots of one card + gap, wrapped so a card leaves at
      // the top just as it re-enters at the bottom (both out of sight).
      const baseY = (cd: Card) => {
        const col = cols[cd.col];
        return g + wrap(-1, col.n - 1, col.off + cd.k) * step;
      };
      // While a card is open its two columns share one ring, a slot longer
      // than the open card's own column (it takes two slots).
      const ringLength = (o: Open) => (cols[o.c].n + 1) * step;
      const ringTop = () => -2 * step;
      const onRing = (o: Open, y: number) =>
        ringTop() + wrap(0, ringLength(o), y - ringTop());

      const rectOf = (i: number): Rect => {
        const cd = cards[i];
        if (O) {
          if (i === O.e)
            return {
              x: baseX(Math.min(O.c, O.nb)),
              y: onRing(O, O.y),
              w: 2 * colW + g,
              h: 2 * h + g,
              o: 1,
            };
          if (O.dropped.has(i)) return { ...shown[i], o: 0 };
          const s = O.slot.get(i);
          if (s !== undefined)
            return {
              x: baseX(cd.col),
              y: onRing(O, O.y + s * step),
              w: colW,
              h,
              o: 1,
            };
        }
        return { x: baseX(cd.col), y: baseY(cd), w: colW, h, o: 1 };
      };
      const periodOf = (o: Open | null, i: number) =>
        o && (i === o.e || o.slot.has(i))
          ? ringLength(o)
          : cols[cards[i].col].n * step;
      const seen = (r: Rect) => r.o > 0 && r.y < H && r.y + r.h > 0;
      const near = (y: number, period: number, to: number) =>
        y + Math.round((to - y) / period) * period;

      const measure = () => {
        W = root.clientWidth;
        H = root.clientHeight;
        u = unit();
        g = GAP;
        // Three columns while each loop is still long enough to hide its
        // wrap with a card open (it then shows one slot less).
        const fits = (c: number) => {
          const s = ((W - g * (c - 1)) / c) * RATIO + g;
          return (Math.floor(N / c) - 1) * s >= H;
        };
        const nextC = W >= TWO_COLUMNS_BELOW && fits(3) ? 3 : 2;
        colW = (W - g * (nextC - 1)) / nextC;
        h = colW * RATIO;
        step = h + g;
        if (nextC !== C) {
          C = nextC;
          cards = els.map((el, i) => ({
            el,
            col: i % C,
            k: Math.floor(i / C),
            last: { t: "", w: -1, h: -1, o: -1, z: -1 },
          }));
          cols = Array.from({ length: C }, (_, c) => ({
            n: cards.filter((s) => s.col === c).length,
            // Middle column starts half a card down, so the rows stagger.
            off: c % 2 ? -0.5 : 0,
            speed: { m: calm ? 0 : 1 },
            dir: c % 2 ? 1 : -1,
            par: calm ? 1 : c % 2 ? -SCROLL : SCROLL, // all together with reduced motion
          }));
        }
      };

      const write = (cd: Card, r: Rect, z: number) => {
        const L = cd.last;
        const st = cd.el.style;
        // Phones and tablets: a card well out of sight rests, neither moved
        // nor painted. (On desktop all stay, for the Tab key to reach.)
        const away = !isDesktop() && (r.y > H + g || r.y + r.h < -g);
        if (away !== (cd.away ?? false)) {
          cd.away = away;
          st.visibility = away || r.o === 0 ? "hidden" : "";
        }
        if (away) return;
        const t = `translate3d(${r.x.toFixed(1)}px, ${r.y.toFixed(1)}px, 0)`;
        if (t !== L.t) {
          st.transform = t;
          L.t = t;
        }
        const w = Math.round(r.w * 10) / 10;
        const hh = Math.round(r.h * 10) / 10;
        if (w !== L.w || hh !== L.h) {
          st.width = `${w}px`;
          st.height = `${hh}px`;
          L.w = w;
          L.h = hh;
        }
        const o = Math.round(r.o * 100) / 100;
        if (o !== L.o) {
          st.opacity = o === 1 ? "" : String(o);
          st.visibility = o === 0 ? "hidden" : "";
          st.pointerEvents = o < 1 ? "none" : "";
          L.o = o;
        }
        if (z !== L.z) {
          st.zIndex = String(z);
          L.z = z;
        }
      };

      const render = () => {
        if (!cards.length || colW <= 0) return;
        const p = move ? move.p.v : 1;
        for (let i = 0; i < cards.length; i++) {
          let r: Rect;
          if (move) {
            const a = move.from[i];
            const b = move.to[i];
            r = {
              x: a.x + (b.x - a.x) * p,
              y: a.y + (b.y - a.y) * p,
              w: a.w + (b.w - a.w) * p,
              h: a.h + (b.h - a.h) * p,
              o: a.o + (b.o - a.o) * p,
            };
          } else r = rectOf(i);
          shown[i] = r;
          write(cards[i], r, O?.e === i || move?.featured.has(i) ? 2 : 0);
        }
      };

      // ── drift + scroll ──────────────────────────────────────────
      let hoverCol = -1;
      let push = 0; // px/s from the wheel
      let owed = 0; // px a finger has dragged that the wall has yet to make up
      const setSpeeds = () => {
        cols.forEach((c, i) => {
          const hold = calm || O !== null || move !== null || i === hoverCol;
          gsap.to(c.speed, {
            m: hold ? 0 : 1,
            duration: hold ? 0.8 : 1.4,
            ease: hold ? "power2.out" : "power2.inOut",
            overwrite: true,
          });
        });
      };

      // Scroll: content moves up by `px` (times each column's rate,
      // which sends every other column down).
      // With a card open, its two columns are one, going up; the third goes
      // the other way.
      const rate = (i: number) => {
        if (!O) return cols[i].par;
        const mine = Math.abs(cols[i].par);
        return i === O.c || i === O.nb
          ? (Math.abs(cols[O.c].par) + Math.abs(cols[O.nb].par)) / 2
          : calm
            ? mine
            : -mine;
      };
      const scrollBy = (px: number) => {
        if (!px || move || step <= 0) return;
        if (O) {
          const o = O;
          o.y = onRing(o, o.y - px * rate(o.c));
          cols.forEach((c, i) => {
            if (i !== o.c && i !== o.nb) c.off -= (px * rate(i)) / step;
          });
        } else for (const c of cols) c.off -= (px * c.par) / step;
      };

      let laid = false;
      const tick = (_t: number, deltaMs: number) => {
        // Still while the page slides in or out, on a phone (lib/leave.ts).
        if (laid && arriving()) return;
        laid = step > 0;
        const dt = Math.min(deltaMs / 1000, 0.05);
        push *= Math.exp(-dt * 2.2);
        if (Math.abs(push) < 0.5) push = 0;
        if (!move && step > 0) {
          // A finger on the wall holds the drift (no moving targets under
          // a tap); it drifts on a moment after it lets go.
          if (!O && !drag && performance.now() > heldUntil)
            for (const c of cols)
              c.off += (DRIFT * u * c.dir * c.speed.m * dt) / step;
          const now = owed * (1 - Math.exp(-dt * FOLLOW));
          owed -= now;
          scrollBy(push * dt + now);
        }
        render();
      };

      // ── open / close ────────────────────────────────────────────
      // Back to plain loops, keeping the open card where it is: its column
      // closes up below it; in the other column the card above it stays put,
      // the covered ones fade back in under it and the rest close up.
      const settle = (o: Open) => {
        cols[o.c].off = (onRing(o, o.y) - g) / step - cards[o.e].k;
        let last = -1;
        let top = -1;
        for (const [i, s] of o.slot)
          if (cards[i].col === o.nb && s > top) {
            top = s;
            last = i;
          }
        if (last >= 0)
          cols[o.nb].off =
            (onRing(o, o.y + top * step) - g) / step - cards[last].k;
      };

      const makeOpen = (i: number, side: number): Open => {
        const e = cards[i];
        const c = e.col;
        const nb = c === 0 ? 1 : c === C - 1 ? c - 1 : c + side;
        const nc = cols[c].n;
        // Fully in view, clear of the faded edges and the caption (top right).
        const top = Math.max(H * FADE, CAPTION * u);
        const bottom = H - Math.max(g, H * FADE) - (2 * h + g);
        const o: Open = {
          e: i,
          c,
          nb,
          y: clamp(top, Math.max(top, bottom), baseY(e)),
          slot: new Map(),
          dropped: new Set(),
        };
        // Its own column: the rest follow it round the ring, in order.
        cards.forEach((m, j) => {
          if (m.col === c && j !== i) o.slot.set(j, 1 + wrap(0, nc, m.k - e.k));
        });
        // The other column: keep enough cards to fill the same ring, starting
        // right below the open card wherever that moves the cards least.
        const ring = cards
          .map((m, j) => ({ m, j }))
          .filter(({ m }) => m.col === nb)
          .sort((a, b) => a.m.k - b.m.k);
        const nn = ring.length;
        const kept = nn - clamp(0, nn - 1, nn - nc + 1);
        const length = ringLength(o);
        let best = 0;
        let least = Infinity;
        for (let s = 0; s < nn; s++) {
          let cost = 0;
          for (let r = 0; r < kept; r++) {
            const from = baseY(ring[(s + r) % nn].m);
            cost += Math.abs(
              near(onRing(o, o.y + (2 + r) * step), length, from) - from,
            );
          }
          if (cost < least) {
            least = cost;
            best = s;
          }
        }
        for (let r = 0; r < nn; r++) {
          const { j } = ring[(best + r) % nn];
          if (r < kept) o.slot.set(j, 2 + r);
          else o.dropped.add(j);
        }
        return o;
      };

      // Which way a card travels: never across the screen to reach a copy of
      // itself that sits out of sight anyway.
      const pathOf = (
        F: Rect,
        T: Rect,
        pF: number,
        pT: number,
      ): [Rect, Rect] => {
        if (F.o === 0) return [{ ...T, o: 0 }, T]; // fades in where it lands
        if (T.o === 0) return [F, { ...F, o: 0 }]; // fades out where it is
        if (!seen(T)) return [F, { ...T, y: near(T.y, pT, F.y) }];
        if (!seen(F)) return [{ ...F, y: near(F.y, pF, T.y) }, T];
        return [F, T];
      };

      let openCount: gsap.core.Tween | null = null;
      const go = (next: number | null) => {
        if (!cards.length || (next === null ? !O : O?.e === next)) return;
        openCount?.kill();
        const fromP = cards.map((_, i) => periodOf(O, i));
        const from = shown.map((r) => ({ ...r }));
        const featured = new Set<number>();
        if (O) {
          featured.add(O.e);
          settle(O);
          O = null;
        }
        if (next !== null && cards[next]) {
          O = makeOpen(next, sideRef.current);
          featured.add(next);
          const card = els[next];
          const turned = card.querySelector<HTMLElement>("[data-flip]");
          const face = turned ? (side.get(turned) ?? 0) : 0; // the face it's turning to
          openCount?.kill();
          openCount = gsap.delayedCall(OPEN_TIME * 0.5, () =>
            playLive(liveOf(card, face)),
          );
        }
        move?.tween?.kill();
        for (const c of cols) {
          gsap.killTweensOf(c); // a scroll-into-view in flight
          gsap.killTweensOf(c.speed);
          c.speed.m = 0;
        }
        push = 0;
        const pairs = cards.map((_, i) =>
          pathOf(from[i], rectOf(i), fromP[i], periodOf(O, i)),
        );
        const m: Move = {
          from: pairs.map((q) => q[0]),
          to: pairs.map((q) => q[1]),
          p: { v: 0 },
          featured,
          tween: null,
        };
        move = m;
        const done = () => {
          if (move !== m) return;
          move = null;
          push = 0;
          setSpeeds();
        };
        if (calm) {
          m.p.v = 1;
          render();
          done();
          return;
        }
        m.tween = gsap.to(m.p, {
          v: 1,
          duration: O ? OPEN_TIME : CLOSE_TIME,
          ease: "power3.inOut",
          onComplete: done,
        });
      };
      focusRef.current = go;

      // ── input ───────────────────────────────────────────────────
      const colAt = (clientX: number) =>
        clamp(
          0,
          C - 1,
          Math.floor(
            (clientX - root.getBoundingClientRect().left + g / 2) / (colW + g),
          ),
        );
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse" || C === 0) return;
        const c = colAt(e.clientX);
        if (c !== hoverCol) {
          hoverCol = c;
          setSpeeds();
        }
      };
      const onLeave = () => {
        hoverCol = -1;
        setSpeeds();
      };
      const onWheel = (e: WheelEvent) => {
        // The wheel belongs to the showreel: the page (or the panel) never
        // scrolls under it, so the caption and the faded edges stay put at
        // every width. Nothing scrolls mid-glide.
        e.preventDefault();
        if (move) return;
        const dy =
          e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1);
        push = clamp(-2400, 2400, push + dy * WHEEL);
      };
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerleave", onLeave);
      // Touch / pen, at every width: drag to scroll, flick
      // to coast. A drag doesn't open the card it started on.
      let drag: {
        id: number;
        y: number;
        t: number;
        v: number;
        way: number; // 1, or -1 on a column that scrolls the other way
        moved: boolean;
      } | null = null;
      let dragged = false;
      let heldUntil = 0;
      const onDown = (e: PointerEvent) => {
        // Every width: on phones and tablets too the wall is the panel's
        // whole content, so a drag scrolls it.
        if (e.pointerType === "mouse" || C === 0) return;
        drag = {
          id: e.pointerId,
          y: e.clientY,
          t: performance.now(),
          v: 0,
          way: Math.sign(rate(colAt(e.clientX))),
          moved: false,
        };
        dragged = false;
        push = owed = 0;
      };
      const onDrag = (e: PointerEvent) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dy = e.clientY - drag.y;
        if (!drag.moved && Math.abs(dy) < 8) return;
        drag.moved = dragged = true;
        const now = performance.now();
        const dt = Math.max(1, now - drag.t) / 1000;
        drag.v = drag.v * 0.6 + (-dy / dt) * 0.4;
        drag.y = e.clientY;
        drag.t = now;
        if (calm) scrollBy(-dy * drag.way);
        else owed -= dy * drag.way;
      };
      const onUp = (e: PointerEvent) => {
        if (!drag || e.pointerId !== drag.id) return;
        if (drag.moved && !move) push = clamp(-2400, 2400, drag.v * drag.way);
        drag = null;
        heldUntil = performance.now() + 2000;
      };
      const onClickCapture = (e: Event) => {
        if (!dragged) return;
        dragged = false;
        e.stopPropagation();
        e.preventDefault();
      };
      root.addEventListener("pointerdown", onDown);
      root.addEventListener("pointermove", onDrag);
      root.addEventListener("pointerup", onUp);
      root.addEventListener("pointercancel", onUp);
      root.addEventListener("click", onClickCapture, true);

      // Keyboard: the focused card's column holds still, and the card is
      // brought fully into view first.
      const onFocusIn = (e: FocusEvent) => {
        const el = (e.target as Element | null)?.closest?.<HTMLElement>(
          "[data-reel]",
        );
        if (!el) return;
        const i = Number(el.dataset.reel);
        const cd = cards[i];
        if (!cd) return;
        hoverCol = cd.col;
        setSpeeds();
        // Only for keyboard focus (a click focuses too, then opens).
        if (O || move || !el.matches(":focus-visible")) return;
        const y = baseY(cd);
        const want = clamp(
          Math.max(g, H * FADE),
          Math.max(g, H - h - Math.max(g, H * FADE)),
          y,
        );
        if (Math.abs(want - y) > 1)
          gsap.to(cols[cd.col], {
            off: `+=${(want - y) / step}`,
            duration: calm ? 0 : 0.6,
            ease: "power2.out",
          });
      };
      const onFocusOut = (e: FocusEvent) => {
        if ((e.relatedTarget as Element | null)?.closest?.("[data-reel]"))
          return;
        hoverCol = -1;
        setSpeeds();
      };
      root.addEventListener("wheel", onWheel, { passive: false });
      root.addEventListener("focusin", onFocusIn);
      root.addEventListener("focusout", onFocusOut);

      // A resize re-measures everything; an open card closes at once.
      const ro = new ResizeObserver(() => {
        move?.tween?.kill();
        move = null;
        if (O) settle(O);
        O = null;
        measure();
        setSpeeds();
        render();
        if (openRef.current !== null) setOpen(null);
      });

      measure();
      render();
      ro.observe(root);
      gsap.ticker.add(tick);

      // ── Light ⇄ Dark flip ───────────────────────────────────────
      const flips = gsap.utils.toArray<HTMLElement>("[data-flip]", root);
      const side = new Map<HTMLElement, number>();
      const lastFlip = new Map<HTMLElement, number>();
      // The theme it turns to goes on top and wipes over in a circle from
      // (x, y), relative to the card; no point: the dark-mode switch corner.
      const flip = (el: HTMLElement, at?: { x: number; y: number }) => {
        const s = 1 - (side.get(el) ?? 0);
        side.set(el, s);
        lastFlip.set(el, performance.now());
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        const x = at?.x ?? w * FLIP_FROM[0];
        const y = at?.y ?? h * FLIP_FROM[1];
        const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 2;
        const top = el.querySelector<HTMLElement>(`[data-face="${s}"]`);
        const under = el.querySelector<HTMLElement>(`[data-face="${1 - s}"]`);
        if (!top || !under) return;
        gsap.killTweensOf([top, under]);
        gsap.set(under, { zIndex: 0, clipPath: "none" });
        gsap.set(top, { zIndex: 1 });
        gsap.fromTo(
          top,
          { clipPath: `circle(0px at ${x}px ${y}px)` },
          {
            clipPath: `circle(${far}px at ${x}px ${y}px)`,
            duration: calm ? 0 : FLIP_TIME,
            ease: "power2.inOut",
            // Then unclipped: the card may still grow (opened).
            onComplete: () => void gsap.set(top, { clipPath: "none" }),
          },
        );
        playLive(liveOf(el, s));
      };
      // ── live dashboards ─────────────────────────────────────────
      const lives = new Map<HTMLElement, gsap.core.Timeline>();
      const playLive = (live: Element | null | undefined) => {
        if (!(live instanceof HTMLElement) || calm) return;
        lives.get(live)?.kill();
        lives.set(live, liveTimeline(live));
      };
      // The face showing now: a flipping card counts up as it turns.
      const liveOf = (card: Element, face: number) =>
        card.querySelector(`[data-live="${face}"]`);

      // ── recordings ──────────────────────────────────────────────
      // A recording loads when its card first comes into view and plays only
      // while it's there; out of sight it's paused, so at most a few run at
      // once. Not with reduced motion: the still stays.
      const videos = els.flatMap((el, i) => {
        const v = el.querySelector<HTMLVideoElement>("[data-video]");
        return v ? [{ v, i }] : [];
      });
      const playVideos = () => {
        if (arriving()) {
          watch = gsap.delayedCall(0.3, playVideos);
          return;
        }
        for (const { v, i } of videos) {
          const on = seen(shown[i]);
          if (on && v.paused) {
            if (!v.getAttribute("src")) {
              // (a film's edges are sharp and its file small: sized for the
              // card opened, two columns wide)
              const w = colW * (v.dataset.full ? 2 : 1);
              const wide = w * window.devicePixelRatio > 800 ? 1280 : 800;
              v.src = `/videos/playground/${v.dataset.video}-${wide}.mp4`;
              v.onplaying = () => {
                v.classList.remove("opacity-0");
                // A film fills the card: its still goes once it's faded in,
                // or its colour rims the card's edge.
                const still = v.previousElementSibling;
                if (v.dataset.full && still instanceof HTMLElement)
                  gsap.set(still, { visibility: "hidden", delay: 0.35 });
              };
            }
            // Refused (a phone saving power): the still stays.
            v.play().catch(() => {});
          } else if (!on && !v.paused) v.pause();
        }
        watch = gsap.delayedCall(0.3, playVideos);
      };
      let watch: gsap.core.Tween | null = calm
        ? null
        : gsap.delayedCall(0.3, playVideos);

      const offs: (() => void)[] = [];
      for (const el of flips) {
        const card = el.closest<HTMLElement>("[data-reel]");
        if (!card) continue;
        const enter = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          flip(el, { x: e.clientX - r.left, y: e.clientY - r.top });
        };
        card.addEventListener("pointerenter", enter);
        offs.push(() => card.removeEventListener("pointerenter", enter));
      }
      // The screen that fades: pointing at it plays it again.
      for (const card of els) {
        const live = card.querySelector("[data-piece]")?.parentElement;
        if (!live) continue;
        const enter = () => {
          if (!lives.get(live)?.isActive()) playLive(live);
        };
        card.addEventListener("pointerenter", enter);
        offs.push(() => card.removeEventListener("pointerenter", enter));
      }
      const timers: gsap.core.Tween[] = [];
      let offEnter = () => {};
      if (!calm) {
        flips.forEach((el, i) => {
          const again = () => {
            const card = el.closest("[data-reel]");
            const recent =
              performance.now() - (lastFlip.get(el) ?? 0) < FLIP_EVERY * 600;
            const opened = card?.getAttribute("aria-expanded") === "true";
            // Only where it can be seen: no wipes off screen.
            const k = card ? els.indexOf(card as HTMLElement) : -1;
            const inView = k >= 0 && seen(shown[k]);
            if (inView && !card?.matches(":hover") && !recent && !opened)
              flip(el);
            timers[i] = gsap.delayedCall(FLIP_EVERY, again);
          };
          timers[i] = gsap.delayedCall(2 + i * 1.7, again);
        });

        // Live screens that don't flip replay on their own, while in view.
        els.forEach((card, i) => {
          if (card.querySelector("[data-flip]") || !liveOf(card, 0)) return;
          const slot = timers.length;
          const again = () => {
            // Not while it's open: let the figures sit still to be read.
            if (seen(shown[i]) && O?.e !== i) playLive(liveOf(card, 0));
            timers[slot] = gsap.delayedCall(LIVE_EVERY, again);
          };
          timers[slot] = gsap.delayedCall(1.6 + i * 0.37, again);
        });

        // The way in (after the preloader on a first load): a wave — each
        // column rises up from below in turn, left to right, its cards one
        // after another, settling from a slight shrink.
        const inners = gsap.utils.toArray<HTMLElement>("[data-inner]", root);
        // (sliding in, on a phone: the slide is the entrance)
        const slide = arriving() !== 0;
        gsap.set(inners, { autoAlpha: slide ? 1 : 0 });
        offEnter = whenLoaded(() => {
          if (slide) return;
          const top = root.getBoundingClientRect().top;
          const at = (el: HTMLElement) => {
            const r = (el.parentElement ?? el).getBoundingClientRect();
            const col = Math.round(
              (r.left - root.getBoundingClientRect().left) /
                Math.max(1, r.width),
            );
            return (
              col * 0.14 + Math.max(0, (r.top - top) / root.clientHeight) * 0.35
            );
          };
          gsap.fromTo(
            inners,
            { autoAlpha: 0, y: 140 * u, scale: 0.92 },
            {
              autoAlpha: 1,
              y: 0,
              scale: 1,
              duration: 1.4,
              ease: "expo.out",
              delay: (_, el: HTMLElement) => 0.05 + at(el),
              clearProps: "scale",
            },
          );
        });
      }

      return () => {
        offEnter();
        gsap.ticker.remove(tick);
        ro.disconnect();
        move?.tween?.kill();
        root.removeEventListener("pointermove", onMove);
        root.removeEventListener("pointerleave", onLeave);
        root.removeEventListener("wheel", onWheel);
        root.removeEventListener("focusin", onFocusIn);
        root.removeEventListener("pointerdown", onDown);
        root.removeEventListener("pointermove", onDrag);
        root.removeEventListener("pointerup", onUp);
        root.removeEventListener("pointercancel", onUp);
        root.removeEventListener("click", onClickCapture, true);
        root.removeEventListener("focusout", onFocusOut);
        timers.forEach((t) => t.kill());
        openCount?.kill();
        lives.forEach((t) => t.kill());
        watch?.kill();
        videos.forEach(({ v }) => v.pause());
        offs.forEach((fn) => fn());
        focusRef.current = () => {};
      };
    },
    { scope: ref },
  );

  return (
    <div
      ref={ref}
      data-quiet-hover
      className="absolute inset-0 touch-none overflow-clip"
    >
      <div className="absolute inset-0">
        {showreel.map((shot, i) => (
          <ShotCard
            key={shot.title}
            shot={shot}
            index={i}
            open={open === i}
            onToggle={toggle}
          />
        ))}
      </div>
    </div>
  );
}
