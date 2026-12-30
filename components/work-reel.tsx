"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { STUDY_SIZES, WorkDetail } from "@/components/work-detail";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { arriving, hasLeft, useLeave } from "@/lib/leave";
import { coverFit, FEATURED, projects, reel } from "@/lib/work";
import { tie } from "@/lib/tie";
import { workOpen } from "@/lib/work-open";
import { allProjects } from "@/lib/site";
import { studyAt, studyClosed, useStudyUrl } from "@/lib/study-url";
import { play } from "@/lib/sound";
import { grow, isWhole, ratioOf, ungrow } from "@/lib/grow";
import { isDesktop, isLite } from "@/lib/screen";

// Work (Figma 36:1789): the projects as one vertical strip of covers down
// the middle of the panel, their names listed on the left.
// - Scrolling the panel runs through the projects, one snap point each. At
//   rest the cover on the centre line is the active one, at full size
//   420×350; its neighbours shrink to 308 and 169 wide, same shape. Cards as in All
//   projects: the site's one corner at every size, 4 apart.
// - While it scrolls, the strip turns into the face of a wheel: every cover
//   takes the active one's width and the strip bends round a horizontal
//   axle (real 3D, in perspective), so the ends roll away from you and
//   narrow. The faster it goes, the more it bends; as it settles it flattens
//   back into the straight strip above. The two ends also blur with speed.
// - The list slides along so the active name sits on the centre line,
//   crisp; the other names fade out above and below it.
// - It plays by itself: the strip glides down, slowly and continuously
//   (not a step at a time). A cover under the mouse pauses it where it is
//   (no drift on to the next project); it plays on as soon as the mouse
//   leaves. It eases to a stop while a cover is open, and waits a few
//   seconds after you scroll, click or press a key. The glide only shifts the
//   strip: the panel's own scroll stays put (writing it every frame makes
//   iOS flicker, and fights the finger). When you take over, the strip eases
//   on to the nearest project.
// - Click a cover: it comes to the middle and opens out to fill the whole
//   panel, then becomes the project's case study (components/
//   work-detail.tsx): scroll on for the details. Back or Esc puts it back.
// - Hover a cover: the whole frame swells 5% and sways after the cursor
//   (it leans and drifts towards it), lifted over its neighbours.
// - Click a name to bring that project to the middle; tabbing through the
//   names does the same.
// The panel scrolls natively (wheel, trackpad, touch, keys); the strip
// follows the scroll position with a little easing. It loops: after the
// last project comes the first again, both ways. (The scroll length holds
// several laps; once scrolling stops, it quietly moves back to the middle
// lap, at the same project.) Opens on the first project. Reduced
// motion: no easing, no intro, no autoplay.
//
// Render it as the only child of <Panel>: it uses the panel as its
// scroller (a sticky stage, then a spacer that gives the scroll length).

const STEP = 160; // Figma px of scrolling per project
// Frame sizes in Figma px (× --u, so they scale with the viewport). The
// active one is 420×350 (6:5, wider than Figma's 380); every frame has its shape, so the covers inside
// are all cropped alike — smaller frames are just smaller.
const SHAPE = 350 / 420; // height / width
const SIZES: [number, number][] = [
  [420, 350], // active
  [308, 308 * SHAPE], // one away
  [169, 169 * SHAPE], // two or more away
];
// Phones and tablets: on a tall screen five covers — the active one and one
// either side whole, and only a hint of the next at the top and the foot. A
// shorter screen doesn't shrink them to fit all five: the active one keeps
// its size (SAFE) as long as it's whole with some room round it, and the
// others run off the top and the foot. Same shape; see measure().
const SHAPE_NARROW = 350 / 380;
const SIZES_NARROW: [number, number][] = [
  [380, 350],
  [228, 228 * SHAPE_NARROW],
  [130, 130 * SHAPE_NARROW],
];
const GAP = 4; // Figma px between two covers, as in All projects
const HINT = 36; // CSS px of the outermost covers in view
const SAFE_W = 0.79; // the active cover's least width, as a share of the panel's…
const SAFE_MAX = 480; // …up to this, CSS px
const SAFE_Y = 56; // CSS px kept above and below it (the squares, the counter)
const ZOOM = 0.15; // the active cover sits a little larger in its frame (Figma: 616×410 in a 373-wide frame)
// The names list's own scale: --u, but no less than 0.75 (its text stops at
// 12px; --u-names in globals.css).
const NAMES_U = 0.75;
const ROW = 21; // Figma px per name: Sixrow Bold 16 cap height (11) + gap 10
// Minimap at the right edge (Figma 52:2109): a column of rounded squares, one per project in its own colour — the
// active one 20 across, then 16 and 12 either side, 16 apart. They roll
// along with the strip, growing as they near the middle.
const yearOf = (i: number) => (reel[i].year ? `‘${reel[i].year}` : "");
const TICK_GAP = 60; // ms between two scroll ticks
const HOVER_AFTER = 250; // ms after one before a hover ticks again
const DOT_SIZE = [16, 12, 8, 0]; // Figma px at 0, 1, 2, 3 places out
const DOT_AT = [0, 30, 56, 72]; // centre offset at 0, 1, 2, 3 places out (16 apart)
const ROW_ON = 24 / 16; // the name on the centre line: 24 to the others' 16 (Figma 137:9924)
const ROW_IN = 21; // …this far in, past its arrow (9, and 12 to the name)
const ROW_GAP = 2.75; // Figma px the names either side make way, so the gaps stay 10
const DOT_SIZE_NARROW = [14, 10, 6, 0]; // phones and tablets (Figma 90:312)
const DOT_AT_NARROW = [0, 18, 32, 41]; // …6 apart
const DOTS = 7; // drawn: three either side of the middle
const lerpAt = (table: number[], d: number) => {
  const a = Math.min(Math.abs(d), table.length - 1);
  const i = Math.min(Math.floor(a), table.length - 2);
  return table[i] + (table[i + 1] - table[i]) * (a - i);
};
const EASE = 9; // 1/s: how quickly the strip catches up with the scroll
const EDGE = 16; // CSS px kept clear beside the active cover on narrow panels
// The wheel at full speed: the panel's top and bottom edges show the
// strip turned this far round, seen from this far away (× panel height).
const WHEEL_EDGE = (68 * Math.PI) / 180;
const WHEEL_VIEW = 0.75;
const SPIN_FULL = 0.55; // projects of lag that count as full speed
const SPIN_EASE = 10; // 1/s: how quickly the bend follows the speed
// While scrolling, the covers towards the two ends blur, more the faster it
// moves. (Each cover blurs itself: a backdrop-filter over 3D content breaks.)
const BLUR_MAX = 14; // Figma px
const BLUR_REST = 0; // Figma px at the ends when still (none: sharp at rest)
const BLUR_PER_SPEED = 22; // Figma px of blur per project of lag
const BLUR_FROM = 0.3; // clear inside this share of the half-height
const AUTO_SPEED = 0.3; // projects a second, when it plays by itself
const AUTO_SPEED_NARROW = 0.2; // the same, on phones and tablets
const AUTO_RAMP = 1.6; // 1/s: how gently it gets going and comes to rest
const SETTLE = 6; // 1/s: how quickly a glide cut short eases on to the nearest project
const AUTO_REST = 3; // s without scrolling (or a click / key) before it glides again
const AUTO_PAUSE = 14; // 1/s: how quickly it comes to a halt under the mouse (where it is)
const AUTO_RESUME = 6; // 1/s: how quickly it gets back to speed once the mouse leaves
const SWAY_ZOOM = 1.06; // hovered picture
const SWAY_TILT = 5; // deg, at the frame's edge
const SWAY_SHIFT = 9; // Figma px, at the frame's edge
const PAGE_TIME = 0.55; // s for the names and the minimap to step to the next project
const OPEN_TIME = 0.75; // s to open a cover out to the panel
// Stacking order of the covers.
const Z_CALM = "2"; // settling back after a hover
const Z_HOVER = "3"; // under the cursor: above every other cover
const Z_OPEN = "4"; // opened out to the panel
const LAPS = 15; // laps of the list in the scroll length; we start in the middle one…
const MID = Math.floor(LAPS / 2);
const ROAM = 2; // …and go back to it only from further than this many laps out
// Copies of the names in the list: enough to fill its height (390) above
// and below the active one. Keep that height: the fade is drawn for it, and
// a shorter list cuts into the active name.
const COPIES = 5;
const COPY_MID = Math.floor(COPIES / 2);

// The names fade like the Figma overlay (36:1823), turned into a mask:
// clear only on the centre line, over the whole height of the name there
// (its accents too), and down to the rest's grey before its neighbours.
const FADE =
  "linear-gradient(to bottom, transparent 0%, rgb(0 0 0 / 0.4) 45%, #000 46%, #000 53%, rgb(0 0 0 / 0.38) 54.8%, rgb(0 0 0 / 0.4) 69.5%, transparent 100%)";
// Safari and Edge: the same as the panel's grey laid over the names, as a
// mask is worked out again with every frame they move.
const VEIL =
  "linear-gradient(to bottom, rgb(240 240 240 / 1) 0%, rgb(240 240 240 / 0.6) 45%, rgb(240 240 240 / 0) 46%, rgb(240 240 240 / 0) 53%, rgb(240 240 240 / 0.62) 54.8%, rgb(240 240 240 / 0.6) 69.5%, rgb(240 240 240 / 1) 100%)";

// The way in, first the pile: how many covers land on each other in the
// middle, how long after one another (s), and how long each takes to land.
const PILE = 9;
const PILE_WAIT = 1500; // ms: the longest it waits for their pictures
const SPREAD_WAIT = 300; // ms: the same, coming from another page
let piled = false; // landed already: once a load, not on coming back to Work
const PILE_STEP = 0.12;
const PILE_TIME = 0.5;
const PILE_ALL = (PILE - 1) * PILE_STEP + PILE_TIME;
const pileEase = gsap.parseEase("power3.out");
// Then the spread: how long each cover slides (s), and how much later each
// one further out leaves (up to ENTER_FAR out).
const ENTER_TIME = 1.2;
const ENTER_STEP = 0.09;
const ENTER_FAR = 4;
const ENTER_GLIDE = ENTER_TIME * 0.8; // the glide sets off as the spread slows down
const ENTER_ALL = ENTER_TIME + (ENTER_FAR - 1) * ENTER_STEP;
const enterEase = gsap.parseEase("power3.inOut");

const unit = () =>
  isDesktop()
    ? Math.min(window.innerWidth / 1920, window.innerHeight / 1080)
    : 1;

// Frame size (Figma px) at a distance d from the centre line, in projects.
function sizeAt(d: number, SIZES: [number, number][]): [number, number] {
  const a = Math.min(Math.abs(d), SIZES.length - 1);
  const i = Math.floor(a);
  const t = a - i;
  const [w0, h0] = SIZES[i];
  const [w1, h1] = SIZES[Math.min(i + 1, SIZES.length - 1)];
  return [w0 + (w1 - w0) * t, h0 + (h1 - h0) * t];
}

export function WorkReel() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [detail, setDetail] = useState<number | null>(null);
  const ctl = useRef({
    open: (i: number) => void i,
    close: () => {},
    swap: (i: number) => void i,
  });
  const leave = useLeave();
  useStudyUrl(detail, "/", {
    open: (i) => ctl.current.open(i),
    close: () => ctl.current.close(),
  });

  // Tell the layout which study is open (the sidebar shows its details and
  // the back button; "Available" steps aside), and how to close it.
  useEffect(() => workOpen.set(detail), [detail]);
  useEffect(() => {
    const off = workOpen.onClose(() => ctl.current.close());
    return () => {
      off();
      workOpen.set(null);
    };
  }, []);

  useGSAP(
    () => {
      const stage = stageRef.current;
      const scroller = stage?.parentElement;
      if (!stage || !scroller) return;
      const frames = gsap.utils.toArray<HTMLElement>("[data-frame]", stage);
      const strip = stage.querySelector<HTMLElement>("[data-strip]");
      let blurNow = 0; // Figma px at the ends, this frame
      // A cover opened goes back to the strip's own corners and picture.
      const unround = (i: number) => {
        const sway = zooms[i]?.parentElement;
        if (sway) sway.style.borderRadius = last[i].r = "";
        ungrow(zooms[i]);
      };
      const zooms = frames.map((f) =>
        f.querySelector<HTMLElement>("[data-zoom]"),
      );
      const rows = gsap.utils.toArray<HTMLElement>("button[data-row]", stage); // the real list
      const track = stage.querySelector<HTMLElement>("[data-track]");
      const dots = gsap.utils.toArray<HTMLElement>("[data-dot]", stage);
      const names = gsap.utils.toArray<HTMLElement>("li", track); // all copies
      const nameLast = names.map(() => "");
      const dotLast = dots.map(() => ({ t: "", s: "", c: "", r: "" }));
      const count = stage.querySelector<HTMLElement>("[data-count]");
      const name = stage.querySelector<HTMLElement>("[data-name]");
      const year = stage.querySelector<HTMLElement>("[data-year]");
      const intro = stage.querySelector<HTMLElement>("[data-intro]");
      const calm = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const lite = isLite();
      const N = frames.length;
      if (N < 2) return;

      let u = 1;
      let tickedAt = 0; // the last scroll tick (detent, below)
      let ticked = -1; // …and its project
      let across = false; // the minimap runs across the top (narrow panels)
      let W = 0;
      let H = 0;
      let BW = 0; // every frame's own size (the active cover's); scaled to its place
      let BH = 0;
      let fit = 1; // shrinks the strip when the panel is narrower than the active cover
      let sizes = SIZES;
      let shape = SHAPE;
      let auto = AUTO_SPEED;
      let rIn = 0; // the covers' corner, and the study's (16, as every card)
      let pos = MID * N + FEATURED; // place on the centre line, in projects (laps included), fractional while moving
      let drawn = NaN;
      let listAt = NaN; // where the names and squares were last drawn
      let active = -1;
      let spin = 0; // 0 = at rest (flat strip), 1 = full speed (full wheel)
      let bentFull = 0; // the wheel's curvature at full speed, 1/px
      // The names list and the minimap step project by project, like a
      // carousel's pagination, not with the strip's every pixel.
      const page = { v: MID * N + FEATURED, to: MID * N + FEATURED };
      // Hover focus: how sharp each cover is kept (1 = the hovered one), and
      // how much the others soften (0–1).
      // Marked here, blurred by CSS (a filter transition on each cover's
      // picture): no per-frame script, no re-render of the strip.
      let focused = -1;
      // The covers load at the strip's size. Pointed at or opened, one fetches
      // the panel's, and takes it on once it's there (not while it opens out).
      const fetchLarge = (i: number) => {
        const img = frames[i].querySelector("img");
        if (!img?.srcset || img.sizes === STUDY_SIZES) return;
        const large = new window.Image();
        large.sizes = STUDY_SIZES;
        large.srcset = img.srcset;
        void large
          .decode()
          .then(() => {
            if (open.i !== i || open.p === 1) img.sizes = STUDY_SIZES;
          })
          .catch(() => {});
      };
      const focus = (i: number) => {
        if (i === focused) return;
        if (i >= 0) fetchLarge(i);
        if (focused >= 0) delete frames[focused].dataset.hot;
        focused = i;
        if (i >= 0) {
          frames[i].dataset.hot = "";
          stage.dataset.hover = "";
          // A soft tick for each cover you move onto (scrolled under a
          // still mouse, the scroll's own tick is enough).
          if (performance.now() - tickedAt > HOVER_AFTER) play("hover");
        } else delete stage.dataset.hover;
        setActive(shown());
      };
      // The project the counter, year and intro tell about: the hovered
      // cover's while there is one, else the one on the centre line.
      const shown = () => (focused >= 0 ? focused : at(Math.round(pos)));
      const open = { i: -1, p: 0 }; // the cover opened out, and how far (0–1)
      // The way in, in seconds: `pile` lands the covers on each other in the
      // middle, `out` spreads them to their places. At rest both are done.
      const enter = { on: false, pile: PILE_ALL, out: ENTER_ALL };
      const layer = strip?.parentElement ?? null;
      const last = frames.map(() => ({
        t: "",
        w: "",
        h: "",
        z: "",
        o: "",
        f: "",
        r: "",
      }));

      const stepPx = () => STEP * u;
      // Where the strip is headed: the scroll, plus what the glide has added
      // (`shift`, whole projects unless it's gliding or settling to `rest`).
      let shift = 0;
      let rest = 0;
      const target = () => scroller.scrollTop / stepPx() + shift;
      const at = (i: number) => ((i % N) + N) % N; // place → project

      const measure = () => {
        u = unit();
        rIn =
          Math.max(
            0,
            parseFloat(
              getComputedStyle(document.documentElement).getPropertyValue(
                "--r-card",
              ),
            ) || 16,
          ) * u;
        W = stage.clientWidth;
        H = stage.clientHeight;
        const small = !isDesktop();
        across = small;
        listAt = NaN;
        sizes = small ? SIZES_NARROW : SIZES;
        shape = small ? SHAPE_NARROW : SHAPE;
        fit = Math.min(1, Math.max(0.2, (W - EDGE * 2) / (sizes[0][0] * u)));
        auto = small ? AUTO_SPEED_NARROW : AUTO_SPEED;
        if (small) {
          const tall = sizes[0][1] + 2 * sizes[1][1]; // the three whole ones
          const [w0, h0] = sizes[0];
          const five = (H - HINT * 2) / tall;
          const safe = Math.min(
            Math.min(W * SAFE_W, SAFE_MAX) / w0,
            (H - SAFE_Y * 2) / h0,
          );
          fit = Math.max(
            0.3,
            Math.min((W - EDGE * 2) / w0, Math.max(five, safe)),
          );
        }
        BW = sizes[0][0] * u * fit;
        BH = BW * shape;
        drawn = NaN;
        // Radius that puts the panel's edges at WHEEL_EDGE round the wheel,
        // in perspective: R·sinA·P / (P + R(1 − cosA)) = H/2.
        const P = WHEEL_VIEW * H;
        const A = WHEEL_EDGE;
        const R = (H * P) / 2 / (P * Math.sin(A) - (H / 2) * (1 - Math.cos(A)));
        bentFull = R > 0 ? 1 / R : 0;
        if (strip) strip.style.perspective = `${P.toFixed(1)}px`;
      };

      let introSwap: gsap.core.Tween | null = null;
      const setActive = (i: number) => {
        if (i === active) return;
        active = i;
        rows.forEach((r, j) => {
          if (j === i) r.setAttribute("aria-current", "true");
          else r.removeAttribute("aria-current");
        });
        if (name) name.textContent = reel[i].name;
        if (year) year.textContent = yearOf(i);
        if (intro && intro.dataset.for !== String(i % projects.length)) {
          intro.dataset.for = String(i % projects.length);
          intro.textContent = tie(reel[i].short);
          // The new text shows at once, coming into focus from a blur (it
          // never fades out or hides in between).
          if (!calm && !lite) {
            introSwap?.kill();
            introSwap = gsap.fromTo(
              intro,
              { filter: `blur(${(6 * unit()).toFixed(2)}px)` },
              { filter: "blur(0px)", duration: 0.4, ease: "power2.out" },
            );
          }
        }
        const nth = String((i % projects.length) + 1).padStart(2, "0");
        if (count) count.textContent = nth;
      };

      let stripMoved = () => {}; // re-checks the hovered cover (set below)
      const render = () => {
        const key = pos + spin * 1e-3 + blurNow * 1e-6 + open.p * 1e-9 + open.i;
        if (key === drawn) return;
        drawn = key;
        stripMoved();
        const bend = spin * bentFull; // curvature, 1/px
        const same = spin; // how far the widths have evened out
        const s = u * fit;
        const gap = GAP * u;
        // The places around the centre line, one per project: k (just above
        // or on it) and up to N/2 either side, each drawn by its project.
        const k = Math.floor(pos);
        const t = pos - k;
        const lo = -Math.floor((N - 1) / 2);
        const hi = lo + N - 1;
        const hs: number[] = [];
        const ws: number[] = [];
        for (let m = lo; m <= hi; m++) {
          const [w] = sizeAt(m - t, sizes);
          const ww = (w + (sizes[0][0] - w) * same) * s;
          ws.push(ww);
          hs.push(ww * shape); // same shape while the widths even out too
        }
        const ys: number[] = new Array(N);
        const z0 = -lo; // index of m = 0
        ys[z0] = H / 2 - t * ((hs[z0] + hs[z0 + 1]) / 2 + gap);
        for (let j = z0 + 1; j < N; j++)
          ys[j] = ys[j - 1] + (hs[j - 1] + hs[j]) / 2 + gap;
        for (let j = z0 - 1; j >= 0; j--)
          ys[j] = ys[j + 1] - (hs[j + 1] + hs[j]) / 2 - gap;
        // On the way in the covers land on each other in the middle, all the
        // active one's size, the furthest first and the active one last (on
        // top); then they spread up and down to their places, the nearest
        // first.
        if (enter.on)
          for (let j = 0; j < N; j++) {
            const m = lo + j;
            const rank = m > 0 ? 2 * m - 1 : -2 * m; // 0 = the active one
            const landed =
              rank < PILE
                ? pileEase(
                    gsap.utils.clamp(
                      0,
                      1,
                      (enter.pile - (PILE - 1 - rank) * PILE_STEP) / PILE_TIME,
                    ),
                  )
                : enter.out > 0 // (too far out for the pile: under it)
                  ? 1
                  : 0;
            const late =
              Math.max(0, Math.min(Math.abs(m - t), ENTER_FAR) - 1) *
              ENTER_STEP;
            const e = enterEase(
              gsap.utils.clamp(0, 1, (enter.out - late) / ENTER_TIME),
            );
            // (All narrow together, so none sticks out beside a nearer one.)
            const slim = enterEase(Math.min(1, enter.out / ENTER_TIME));
            const w0 = sizes[0][0] * s;
            ys[j] = H / 2 + (ys[j] - H / 2) * e;
            ws[j] = Math.max(0.01, (w0 + (ws[j] - w0) * slim) * landed);
            hs[j] = ws[j] * shape;
            const i = at(k + m);
            if (i !== open.i) frames[i].style.zIndex = String(N - rank);
          }

        for (let j = 0; j < N; j++) {
          const m = lo + j;
          const i = at(k + m);
          const el = frames[i];
          const c = last[i];
          // On the wheel: the strip's length wraps round the rim, each frame
          // a flat chord of it, tipped to face out from the axle.
          const y = ys[j] - H / 2;
          const a = y * bend;
          let tr: string;
          let o = "";
          // Every frame is the active cover's size, scaled about its centre
          // to its place: a transform only, no layout or re-drawn picture.
          const sc = `scale(${(ws[j] / BW).toFixed(4)})`;
          const x = ((W - BW) / 2).toFixed(2);
          if (bend < 1e-7) {
            tr = `translate3d(${x}px, ${(ys[j] - BH / 2).toFixed(2)}px, 0) ${sc}`;
          } else {
            const yy = Math.sin(a) / bend;
            const zz = -(1 - Math.cos(a)) / bend;
            const half = (hs[j] * bend) / 2;
            const chord = Math.sin(half) / half;
            tr = `translate3d(${x}px, ${(H / 2 + yy - BH / 2).toFixed(2)}px, ${zz.toFixed(2)}px) rotateX(${((-a * 180) / Math.PI).toFixed(3)}deg) scaleY(${chord.toFixed(4)}) ${sc}`;
            if (Math.abs(a) > 1.5) o = "hidden"; // round the back of the wheel
          }
          if (o !== c.o) el.style.visibility = c.o = o;
          // Blur by how far out it sits (eased in past BLUR_FROM).
          const out = gsap.utils.clamp(
            0,
            1,
            (Math.abs(y) / (H / 2) - BLUR_FROM) / (1 - BLUR_FROM),
          );
          // The hovered cover stays sharp (even at the ends); the others
          // soften while it's hovered.
          const edge = blurNow * u * out * out;
          const bl = Math.round(edge); // whole px: fewer re-blurs
          const f = bl > 0 ? `blur(${bl}px)` : "";
          if (f !== c.f) el.style.filter = c.f = f;
          const w = `${BW.toFixed(2)}px`;
          const h = `${BH.toFixed(2)}px`;
          const z = `scale(${(1 + ZOOM * Math.max(0, 1 - Math.abs(m - t))).toFixed(4)})`;
          if (tr !== c.t) el.style.transform = c.t = tr;
          if (w !== c.w) el.style.width = c.w = w;
          if (h !== c.h) el.style.height = c.h = h;
          const zoom = zooms[i];
          if (zoom && z !== c.z) zoom.style.transform = c.z = z;
          // The same corner at every size: scaled back, in whole px (fewer
          // re-draws on the way). A cover still landing keeps its shape.
          const r = `${Math.round(rIn / Math.max(ws[j] / BW, 0.35))}px`;
          const card = zoom?.parentElement;
          if (card && r !== c.r) card.style.borderRadius = c.r = r;
        }
        // The open cover: from its place in the strip out to the study's
        // first card, the whole panel (lib/grow.ts).
        if (open.i >= 0) {
          const j = (((open.i - (k + lo)) % N) + N) % N;
          const el = frames[open.i];
          const c = last[open.i];
          const p = open.p;
          const w0 = ws[j];
          const h0 = hs[j];
          const y0 =
            H / 2 +
            (ys[j] - H / 2) *
              (bend < 1e-7
                ? 1
                : Math.sin((ys[j] - H / 2) * bend) /
                  ((ys[j] - H / 2) * bend || 1)) -
            h0 / 2;
          const x0 = (W - w0) / 2;
          const zoom = zooms[open.i];
          const m = gsap.utils.wrap(-N / 2, N / 2, open.i - pos);
          const z = 1 + ZOOM * Math.max(0, 1 - Math.abs(m)) * (1 - p);
          const img = zoom?.querySelector("img");
          const { sx, sy, transform, pic } = grow(
            el,
            zoom,
            { w: W, h: H },
            {
              x: x0 * (1 - p),
              y: y0 * (1 - p),
              w: w0 + (W - w0) * p,
              h: h0 + (H - h0) * p,
            },
            ratioOf(img),
            z,
            isWhole(img),
          );
          c.t = transform;
          c.z = pic;
          const sway = zoom?.parentElement;
          if (sway)
            sway.style.borderRadius =
              c.r = `${(rIn / sx).toFixed(2)}px / ${(rIn / sy).toFixed(2)}px`;
          const w = `${W}px`;
          const h = `${H}px`;
          if (w !== c.w) el.style.width = c.w = w;
          if (h !== c.h) el.style.height = c.h = h;
          el.style.visibility = c.o = "";
          el.style.filter = c.f = "";
          // (above the way in's own stacking too)
          el.style.zIndex = enter.on ? String(N + 1) : Z_OPEN;
        }
        // The list holds five copies; the middle one is centred, so the
        // names above and below run on round the loop. The active name
        // sits on the panel's midline, as the counter and the intro do.
        // (They only move as the next project comes to the middle.)
        if (page.v !== listAt) {
          listAt = page.v;
          const kp = Math.floor(page.v);
          const tp = page.v - kp;
          const p = at(kp) + tp;
          const nu = Math.max(u, NAMES_U);
          if (track)
            track.style.transform = `translate3d(0, ${(-(COPY_MID * N + p + 0.5) * ROW * nu).toFixed(2)}px, 0)`;
          // The name on the line grows as it gets there, the rest make way.
          if (!across)
            names.forEach((el, j) => {
              const d = gsap.utils.clamp(-1, 1, j - COPY_MID * N - p);
              const on = 1 - Math.abs(d);
              const big = 1 + (ROW_ON - 1) * on;
              const tr = `translate(${(on * ROW_IN * nu).toFixed(2)}px, ${(d * ROW_GAP * nu).toFixed(2)}px) scale(${big.toFixed(3)})`;
              if (tr !== nameLast[j]) el.style.transform = nameLast[j] = tr;
            });
          // The minimap's squares: the projects around the centre line.
          dots.forEach((el, j) => {
            const m = j - (DOTS - 1) / 2;
            const d = m - tp;
            // Scaled from the largest (16), no layout; the radius is scaled
            // back so the corners stay 4 (narrow: 2, and 1 off the middle) at every size.
            const size = lerpAt(across ? DOT_SIZE_NARROW : DOT_SIZE, d);
            const sc = Math.max(size / DOT_SIZE[0], 0.001);
            const y = Math.sign(d) * lerpAt(across ? DOT_AT_NARROW : DOT_AT, d);
            // Down the right edge; across the top on phones and tablets.
            const off = `calc(-50% + ${(y * u).toFixed(2)}px)`;
            const tr = `translate3d(${across ? `${off}, -50%` : `-50%, ${off}`}, 0) scale(${sc.toFixed(4)})`;
            const c = dotLast[j];
            if (tr !== c.t) el.style.transform = c.t = tr;
            const rad = `${(((across ? 1 + Math.max(0, 1 - Math.abs(d)) : 4) / sc) * u).toFixed(2)}px`;
            if (rad !== c.s) el.style.borderRadius = c.s = rad;
            const slot = at(kp + m);
            const tint = projects[slot % projects.length].tint;
            if (tint !== c.c) el.style.backgroundColor = c.c = tint;
            const r = String(slot);
            if (r !== c.r) el.dataset.row = c.r = r;
          });
        }
        setActive(shown());
      };

      const tick = (_t: number, deltaMs: number) => {
        // Glide by itself, unless held: speed eases in and out.
        if (!calm) {
          const dt = Math.min(deltaMs / 1000, 0.05);
          const free =
            open.i < 0 &&
            !held &&
            !document.hidden &&
            (!enter.on || enter.out > ENTER_GLIDE) &&
            (performance.now() - touchedAt) / 1000 > AUTO_REST;
          if (gliding && !free) touched();
          else if (!free || (hovering && !gliding)) speed = 0;
          else {
            // Gets going gently; under the mouse it halts where it is
            // (no spring on to the next project, the snap stays off) and
            // goes again as soon as the mouse leaves.
            if (hovering) resuming = true;
            else if (speed > auto * 0.98) resuming = false;
            const rate = hovering
              ? AUTO_PAUSE
              : resuming
                ? AUTO_RESUME
                : AUTO_RAMP;
            speed +=
              ((hovering ? 0 : auto) - speed) * (1 - Math.exp(-rate * dt));
            // The glide itself doesn't lag (no bend, no blur).
            gliding = true;
            shift += speed * dt;
            pos += speed * dt;
          }
          if (!gliding && shift !== rest) {
            const left = rest - shift;
            const d =
              Math.abs(left) < 0.0005
                ? left
                : left * (1 - Math.exp(-SETTLE * dt));
            shift = d === left ? rest : shift + d;
            pos += d;
          }
        }
        const goal = target();
        if (calm || open.p >= 1)
          pos = goal; // under a full cover: no catch-up to draw
        else {
          const dt = Math.min(deltaMs / 1000, 0.05);
          pos += (goal - pos) * (1 - Math.exp(-EASE * dt));
          if (Math.abs(goal - pos) < 0.0005) pos = goal;
        }
        // The wheel bends with the speed, smoothed so it breathes.
        if (calm) spin = 0;
        else {
          const want = gsap.utils.clamp(0, 1, Math.abs(goal - pos) / SPIN_FULL);
          const dt = Math.min(deltaMs / 1000, 0.05);
          spin +=
            (want * want * (3 - 2 * want) - spin) *
            (1 - Math.exp(-SPIN_EASE * dt));
          if (spin < 0.001) spin = 0;
        }
        // Blur at the two ends, with the speed (how far the strip lags). Not
        // on phones and tablets: a filter coming and going on a moving layer
        // flickers on iOS. Nor on Safari and Edge, which drop frames over it.
        blurNow =
          across || lite
            ? 0
            : Math.round(
                Math.max(
                  BLUR_REST,
                  calm
                    ? 0
                    : Math.min(BLUR_MAX, Math.abs(goal - pos) * BLUR_PER_SPEED),
                ) * 2,
              ) / 2;
        // A new project on the centre line: the names and squares step to it.
        const to = Math.round(pos);
        if (to !== page.to) {
          // Same lap as the strip (it recentres by whole laps).
          const lap = Math.round((to - page.v) / N) * N;
          page.v += lap;
          page.to = to;
          if (calm) page.v = to;
          else
            gsap.to(page, {
              v: to,
              duration: PAGE_TIME,
              ease: "expo.out",
              overwrite: true,
              onUpdate: () => void (drawn = NaN),
            });
          drawn = NaN;
        }
        render();
      };

      // Autoplay holds while you're using it.
      let touchedAt = performance.now(); // arriving counts: 3 s, then it glides
      let hovering = false; // a cover under the mouse: the glide pauses
      let resuming = false; // back from a hover pause: up to speed quickly
      let speed = 0; // projects a second
      let gliding = false;
      let held = false; // a finger on the strip
      // The glide ends: the strip settles on the nearest project.
      const land = () => {
        if (!gliding) return;
        gliding = false;
        rest = Math.round(shift);
        ticked = at(Math.round(target())); // (the glide's own steps don't tick)
      };
      const touched = () => {
        touchedAt = performance.now();
        speed = 0;
        resuming = false;
        land();
      };

      // Hover sway: the hovered picture swells and leans after the cursor.
      let swaying: HTMLElement | null = null;
      // Stacking: the hovered frame above all the others, one settling
      // back under it, the open cover above everything.
      const calmDown = (el: HTMLElement | null) => {
        if (!el) return;
        const frame = el.parentElement;
        if (frame?.style.zIndex === Z_HOVER) frame.style.zIndex = Z_CALM;
        gsap.to(el, {
          onComplete: () => {
            if (frame?.style.zIndex === Z_CALM) frame.style.zIndex = "";
          },
          scale: 1,
          x: 0,
          y: 0,
          rotationX: 0,
          rotationY: 0,
          duration: 0.8,
          ease: "power3.out",
          overwrite: "auto",
        });
      };
      // The cover under the pointer is the hovered one (sharp, the others
      // soft) — also when the strip moves under a still pointer.
      const tag = stage.querySelector<HTMLElement>("[data-cursor]");
      const tagX = tag
        ? gsap.quickTo(tag, "x", { duration: 0.35, ease: "power3" })
        : null;
      const tagY = tag
        ? gsap.quickTo(tag, "y", { duration: 0.35, ease: "power3" })
        : null;
      let tagOn = false;
      const showTag = (on: boolean) => {
        if (!tag || on === tagOn) return;
        tagOn = on;
        gsap.to(tag, {
          autoAlpha: on ? 1 : 0,
          scale: on ? 1 : 0.6,
          duration: on ? 0.3 : 0.2,
          ease: on ? "back.out(2)" : "power2.in",
          overwrite: "auto",
        });
      };
      // Just below and right of the pointer's tip.
      const placeTag = (cx: number, cy: number, now = false) => {
        if (!tag) return;
        const r = stage.getBoundingClientRect();
        const x = cx - r.left + 14 * Math.max(u, 0.75);
        const y = cy - r.top + 18 * Math.max(u, 0.75);
        if (now || !tagOn) gsap.set(tag, { x, y });
        tagX?.(x);
        tagY?.(y);
      };
      const aim = (frame: HTMLElement | null) => {
        // The open cover fills the panel: it stays put. (Nor on the way in.)
        const sway =
          frame && !enter.on && Number(frame.dataset.frame) !== open.i
            ? frame.querySelector<HTMLElement>("[data-sway]")
            : null;
        showTag(!!sway);
        hovering = !!sway;
        if (sway !== swaying) {
          calmDown(swaying);
          swaying = sway;
          if (sway && frame) frame.style.zIndex = Z_HOVER;
          focus(sway && frame ? Number(frame.dataset.frame) : -1);
        }
        return sway;
      };
      let pointer: [number, number] | null = null; // last mouse spot over the stage
      let reaim = 0;
      const onStripMove = () => {
        if (!pointer || reaim) return;
        reaim = requestAnimationFrame(() => {
          reaim = 0;
          if (!pointer) return;
          const hit = document.elementFromPoint(pointer[0], pointer[1]);
          aim(
            hit && stage.contains(hit)
              ? hit.closest<HTMLElement>("[data-frame]")
              : null,
          );
        });
      };
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse" || calm) return;
        pointer = [e.clientX, e.clientY];
        placeTag(e.clientX, e.clientY);
        const frame = (e.target as Element).closest<HTMLElement>(
          "[data-frame]",
        );
        const sway = aim(frame);
        if (!frame || !sway) return;
        const r = frame.getBoundingClientRect();
        const nx = gsap.utils.clamp(
          -1,
          1,
          ((e.clientX - r.left) / r.width) * 2 - 1,
        );
        const ny = gsap.utils.clamp(
          -1,
          1,
          ((e.clientY - r.top) / r.height) * 2 - 1,
        );
        gsap.to(sway, {
          scale: SWAY_ZOOM,
          x: nx * SWAY_SHIFT * u,
          y: ny * SWAY_SHIFT * u,
          rotationY: nx * SWAY_TILT,
          rotationX: -ny * SWAY_TILT,
          transformPerspective: 900,
          duration: 0.6,
          ease: "power3.out",
          overwrite: "auto",
        });
      };
      const onOut = () => {
        pointer = null;
        hovering = false; // plays on straight away
        showTag(false);
        calmDown(swaying);
        swaying = null;
        focus(-1);
      };

      // Open a cover out to the whole panel, or put it back.
      let leaving = false; // closing: the study is hidden, not yet gone
      let openedAt = 0;
      const setOpen = (i: number) => {
        const was = open.i;
        if (i === was) return;
        gsap.killTweensOf(open);
        if (i >= 0) {
          if (was >= 0) {
            // Another cover while one was on its way: start this one fresh
            // (and drop a study still waiting to go).
            frames[was].style.zIndex = "";
            unround(was);
            open.p = 0;
            if (leaving) setDetail(null);
          }
          leaving = false;
          fetchLarge(i);
          openedAt = performance.now();
          workOpen.aside(true);
          play("open");
          // The reel holds still under an open cover (it still moves by
          // script): no wheel can drift it or close the study.
          scroller.style.overflowY = "hidden";
          open.i = i;
          if (layer) layer.style.zIndex = "5";
          gsap.to(open, {
            p: 1,
            duration: calm ? 0 : OPEN_TIME,
            ease: "expo.inOut",
            onUpdate: () => void (drawn = NaN),
            onComplete: () => {
              // Under the full cover, the strip moves round to it, so it
              // closes back into the middle.
              go(i);
              setDetail(i); // the case study takes over
              fetchLarge(i);
            },
          });
        } else if (was >= 0) {
          // The study steps aside at once, but unmounts (and the sidebar's
          // game comes back) only once the cover is home: no React work
          // during the shrink.
          const study = stage.querySelector<HTMLElement>("[role=dialog]");
          if (study) {
            gsap.killTweensOf(study); // a fade-in mustn't bring it back
            study.style.visibility = "hidden";
          }
          leaving = true;
          workOpen.aside(false);
          play("close");
          gsap.to(open, {
            p: 0,
            duration: calm ? 0 : OPEN_TIME * 0.85,
            ease: "expo.inOut",
            onUpdate: () => void (drawn = NaN),
            onComplete: () => {
              frames[was].style.zIndex = "";
              unround(was);
              if (layer) layer.style.zIndex = "";
              open.i = -1;
              drawn = NaN;
              leaving = false;
              scroller.style.overflowY = "";
              setDetail(null);
              studyClosed();
              // Keys carry on from this project's name, not from nowhere.
              if (document.activeElement === document.body)
                rows[at(was)]?.focus({ preventScroll: true });
            },
          });
        }
      };
      // From the case study: close, or move on to another project (its
      // cover takes the open frame's place, under the study).
      ctl.current = {
        // (the browser's forward button)
        open: (i: number) => {
          if (open.i >= 0) return ctl.current.swap(i);
          go(i);
          setOpen(i);
        },
        close: () => {
          touched(); // closing is using it: no autoplay straight away
          setOpen(-1);
        },
        swap: (i: number) => {
          if (open.i < 0 || i === open.i || leaving) return;
          frames[open.i].style.zIndex = "";
          unround(open.i);
          open.i = i;
          fetchLarge(i);
          play("open");
          go(i);
          drawn = NaN;
          setDetail(i);
        },
      };
      const onKey = (e: KeyboardEvent) => {
        touched();
        if (e.key === "Escape" && open.i >= 0) setOpen(-1);
      };

      // To project i, the shortest way round from where we are.
      const go = (i: number) => {
        shift = rest = Math.round(shift);
        const d = gsap.utils.wrap(-N / 2, N / 2, i - target());
        scroller.scrollTo({
          top: (Math.round(target() + d) - shift) * stepPx(),
          behavior: "instant",
        });
      };

      // Back to the middle lap once scrolling stops, when it has wandered
      // off, so the loop never runs out: the shift makes up for it, so the
      // strip itself doesn't move.
      let settle = 0;
      const recentre = () => {
        if (held) return;
        const lap = Math.floor(scroller.scrollTop / stepPx() / N);
        if (Math.abs(lap - MID) <= ROAM) return;
        const by = (MID - lap) * N;
        scroller.scrollTop += by * stepPx();
        shift -= by;
        rest -= by;
      };
      // A tick for each project that passes the middle while the visitor
      // scrolls (not while the strip glides by itself);
      // at most one every TICK_GAP, so a hard flick doesn't buzz.
      const detent = () => {
        const i = at(Math.round(target()));
        if (i === ticked) return;
        const first = ticked < 0;
        ticked = i;
        const now = performance.now();
        if (first || gliding || open.i >= 0) return;
        if (now - tickedAt < TICK_GAP) return;
        tickedAt = now;
        play("scroll");
      };
      const onScroll = () => {
        touched(); // only ever the visitor's (or a jump): the glide doesn't scroll
        detent();
        window.clearTimeout(settle);
        // After the snap has finished (scrollend), or a pause where that
        // isn't supported.
        settle = window.setTimeout(recentre, hasEnd ? 600 : 180);
      };
      const hasEnd = "onscrollend" in window;
      const onEnd = () => {
        window.clearTimeout(settle);
        recentre();
      };
      scroller.addEventListener("scrollend", onEnd);
      scroller.addEventListener("scroll", onScroll, { passive: true });

      // Wheel, touch and keys are the visitor's own scrolling.
      const byUser = (e: Event) => {
        // The study scrolls itself: its wheel and keys aren't the reel's
        // (they'd close it as soon as it opened).
        if ((e.target as Element | null)?.closest?.("[role=dialog]")) return;
        touched();
      };

      // A finger down holds the glide for as long as it stays.
      const onTouch = (e: TouchEvent) => {
        held = e.touches.length > 0;
        byUser(e);
      };

      // Click a cover: it opens out from where it is (again: back). A
      // name: to the middle.
      const onClick = (e: MouseEvent) => {
        touched();
        const target = e.target as Element;
        const frame = target.closest<HTMLElement>("[data-frame]");
        if (frame) {
          const i = Number(frame.dataset.frame);
          if (open.i === i) {
            // A double click opens, not opens-and-closes.
            if (performance.now() - openedAt < 500) return;
            return setOpen(-1);
          }
          // Opening: the frame stops swaying and fills the panel, from
          // wherever it sits in the strip.
          calmDown(swaying);
          swaying = null;
          focus(-1);
          showTag(false);
          setOpen(i);
          return;
        }
        const row = target.closest<HTMLElement>("[data-row]");
        if (!row) return;
        // Names that are buttons tick already (components/ui-sounds.tsx);
        // the run-on names and the minimap's squares are spans.
        if (!row.closest("button")) play("click");
        const i = Number(row.dataset.row);
        if (!Number.isFinite(i)) return;
        if (open.i >= 0) setOpen(-1);
        go(i);
        // By keyboard (Enter, Space) its cover can't be clicked: it opens.
        if (!e.detail && row.closest("button")) setOpen(i);
      };
      // Tabbing through the names follows along.
      const onFocus = (e: FocusEvent) => {
        const row = (e.target as Element).closest<HTMLElement>("[data-row]");
        if (row?.matches(":focus-visible")) go(Number(row.dataset.row));
      };
      stage.addEventListener("click", onClick);
      stage.addEventListener("focusin", onFocus);
      stage.addEventListener("pointermove", onMove);
      stage.addEventListener("pointerleave", onOut);
      stripMoved = onStripMove;
      scroller.addEventListener("wheel", byUser, { passive: true });
      scroller.addEventListener("touchstart", onTouch, { passive: true });
      scroller.addEventListener("touchend", onTouch, { passive: true });
      scroller.addEventListener("touchcancel", onTouch, { passive: true });
      window.addEventListener("keydown", onKey);
      scroller.addEventListener("keydown", byUser);

      // A resize changes the scroll length (it scales with --u): keep the
      // same project in the middle.
      const ro = new ResizeObserver(() => {
        const keep = pos;
        measure();
        if (open.i >= 0) {
          // Under an open cover: stay on it.
          go(open.i);
          pos = target();
        } else scroller.scrollTop = (keep - shift) * stepPx();
        render();
      });

      // A project's own address (/infilogis): that project in the middle,
      // and its case study opens straight away.
      const start = studyAt();
      if (start >= 0) {
        pos = MID * N + start;
        page.v = page.to = pos;
      }
      measure();
      scroller.scrollTop = (start >= 0 ? pos : MID * N + FEATURED) * stepPx();
      render();
      ro.observe(stage);
      gsap.ticker.add(tick);
      const opening =
        start >= 0
          ? gsap.delayedCall(calm ? 0 : 0.3, () => {
              touched();
              setOpen(start);
            })
          : null;

      const mm = gsap.matchMedia();
      // The way in (once the pile's pictures are in, or PILE_WAIT): the covers land
      // one after another on a pile in the middle, then spread from it, up
      // and down to their places; then the names slide in and what's round
      // the strip (counter, intro, minimap, the corners) rises.
      mm.add(MOTION_OK, () => {
        // (sliding in, on a phone: the slide is the entrance)
        if (arriving()) return;
        // From another page: the pile is there already, and spreads at once.
        const short = piled || hasLeft();
        const redraw = () => void (drawn = NaN);
        const done = () => {
          enter.on = false;
          enter.pile = PILE_ALL;
          enter.out = ENTER_ALL;
          frames.forEach((f, i) => {
            if (i !== open.i) f.style.zIndex = "";
          });
          redraw();
        };
        enter.on = true;
        enter.pile = short ? PILE_ALL : 0;
        touchedAt = -Infinity; // no 3 s wait: it glides as soon as it's spread
        enter.out = 0;
        redraw();
        render();
        const tl = gsap
          .timeline({ paused: true })
          .to(
            enter,
            {
              pile: PILE_ALL,
              duration: PILE_ALL,
              ease: "none",
              onUpdate: redraw,
            },
            0.3,
          )
          .addLabel("spread", ">-0.35") // (as the last one lands: no pause)
          .to(
            enter,
            {
              out: ENTER_ALL,
              duration: ENTER_ALL,
              ease: "none",
              onUpdate: redraw,
              onComplete: done,
            },
            "spread",
          )
          .from(
            "[data-list]",
            { autoAlpha: 0, x: -16 * u, duration: 1, ease: "expo.out" },
            "spread+=0.7",
          )
          .from(
            "[data-enter]",
            {
              autoAlpha: 0,
              y: 14 * u,
              duration: 1,
              ease: "expo.out",
              stagger: 0.07,
            },
            "spread+=0.8",
          );
        // (A case study opens straight away: no pile first.)
        let gone = false;
        const pile = frames.filter(
          (_, i) =>
            Math.abs(gsap.utils.wrap(-N / 2, N / 2, i - Math.round(pos))) <=
            PILE / 2,
        );
        void Promise.race([
          Promise.all(
            pile.map((f) =>
              f
                .querySelector("img")
                ?.decode()
                .catch(() => {}),
            ),
          ),
          new Promise((r) =>
            window.setTimeout(r, short ? SPREAD_WAIT : PILE_WAIT),
          ),
        ]).then(() => {
          if (gone) return;
          piled = true;
          tl.play(short || start >= 0 ? "spread" : 0);
        });
        return () => {
          gone = true;
          done();
        };
      });

      return () => {
        mm.revert();
        opening?.kill();
        introSwap?.kill();
        if (intro) intro.style.filter = ""; // (cut short, it'd stay blurred)
        gsap.ticker.remove(tick);
        ro.disconnect();
        stage.removeEventListener("click", onClick);
        stage.removeEventListener("focusin", onFocus);
        stage.removeEventListener("pointermove", onMove);
        stage.removeEventListener("pointerleave", onOut);
        stripMoved = () => {};
        cancelAnimationFrame(reaim);
        scroller.removeEventListener("wheel", byUser);
        scroller.removeEventListener("touchstart", onTouch);
        scroller.removeEventListener("touchend", onTouch);
        scroller.removeEventListener("touchcancel", onTouch);
        window.removeEventListener("keydown", onKey);
        scroller.removeEventListener("keydown", byUser);
        scroller.removeEventListener("scroll", onScroll);
        scroller.removeEventListener("scrollend", onEnd);
        window.clearTimeout(settle);
        gsap.killTweensOf(open);
        gsap.killTweensOf(page);
        gsap.killTweensOf(zooms.map((z) => z?.parentElement)); // the sway
        delete stage.dataset.hover;
        frames.forEach((f) => delete f.dataset.hot);
        scroller.style.overflowY = "";
        // Hidden (another page) or gone: the next visit starts closed, with
        // nothing stacked.
        if (layer) layer.style.zIndex = "";
        frames.forEach((f, i) => {
          f.style.zIndex = "";
          unround(i);
        });
        setDetail(null);
        workOpen.aside(false);
      };
    },
    { scope: stageRef },
  );

  return (
    <>
      <div
        ref={stageRef}
        data-quiet-hover
        // Beside the active cover on desktop: `--room` runs from it to the
        // minimap, `--intro` is the intro's width in there (Figma 261; on
        // small screens, where the type stops at 14, 228 or what leaves
        // some air), `--beside` how far the intro and, on the other side,
        // the counter stand from the cover (Figma 112; closer when the room
        // is short, so the intro keeps clear of the minimap too).
        style={
          {
            "--room": "(50% - var(--u) * 231 - 20px)",
            "--intro": "max(var(--u) * 261, min(228px, var(--room) - 32px))",
            "--beside":
              "min(var(--u) * 112, (var(--room) - var(--intro)) * 0.55)",
          } as React.CSSProperties
        }
        className="sticky top-0 h-full overflow-clip"
      >
        {/* "View project" (Figma 61:3007): a white pill that follows the
            pointer over a cover, beside the system cursor */}
        <div
          data-cursor
          aria-hidden
          className="pointer-events-none invisible absolute top-0 left-0 z-[6] flex h-[max(28px,calc(var(--u)*32))] items-center rounded-full bg-white px-[max(12px,calc(var(--u)*16))] font-ui text-[max(12px,calc(var(--u)*14))] leading-none font-medium tracking-[-0.01em] whitespace-nowrap text-black"
        >
          View project
        </div>
        {/* Covers, placed by script (flat at rest, a wheel while moving) */}
        <div className="absolute inset-0">
          <div
            data-strip
            className="absolute inset-0 [perspective-origin:50%_50%]"
          >
            {reel.map((p, i) => {
              // The first ones up (the pile) load ahead of the rest.
              const d = Math.abs(i - FEATURED);
              const far = Math.min(d, reel.length - d) > PILE / 2;
              return (
                <div
                  key={i}
                  data-frame={i}
                  className="absolute top-0 left-0 cursor-pointer will-change-transform"
                >
                  <div
                    data-sway
                    className="absolute inset-0 overflow-clip bg-white [corner-shape:squircle]"
                    style={{ backgroundColor: p.flat }}
                  >
                    {/* While a cover is hovered, the others' pictures blur
                        (6 Figma px; not on Safari and Edge) by CSS: [data-hover] on the stage,
                        [data-hot] on the hovered frame */}
                    <div
                      data-zoom
                      // (its own layer on touch screens: the zoom never redraws the picture)
                      className="absolute inset-0 narrow:will-change-transform transition-[filter] duration-[450ms] ease-out [:root:not(.lite)_[data-hover]_[data-frame]:not([data-hot])_&]:[filter:blur(calc(var(--u)*6))]"
                    >
                      <Image
                        src={p.cover.desktop}
                        alt=""
                        fill
                        // (zoomed and swayed; the panel's size: fetchLarge)
                        sizes="(min-width: 1024px) and (orientation: landscape) 30vw, 100vw"
                        loading="eager" // ready before the glide brings them in (5 pictures, each twice)
                        decoding="sync" // never drawn blank first
                        fetchPriority={
                          i === FEATURED ? "high" : far ? "low" : undefined
                        }
                        style={coverFit(p)}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Names: Sixrow Bold 16 (24 on the centre line), tracking 2%, 10
            apart, 24 from the left edge */}
        <div
          data-list
          className="absolute top-1/2 left-6 h-[calc(var(--u-names)*390)] w-[calc(var(--u-names)*240)] -translate-y-1/2 overflow-clip select-none narrow:sr-only [.lite_&]:[mask-image:none]! [.lite_&]:[-webkit-mask-image:none]!"
          style={{ maskImage: FADE, WebkitMaskImage: FADE }}
        >
          {/* The arrow stays on the line; the names come to it */}
          <svg
            viewBox="0 0 9 11"
            aria-hidden
            className="absolute top-[calc(50%-var(--u-names)*5.5)] left-0 h-[calc(var(--u-names)*11)] w-[calc(var(--u-names)*9)] text-accent"
          >
            <path d="M0 0v11l9-5.5Z" fill="currentColor" />
          </svg>
          <ol
            data-track
            aria-label="Projects"
            className="absolute top-1/2 left-0"
          >
            {Array.from({ length: COPIES }, (_, copy) => copy).flatMap((copy) =>
              reel.map((p, i) =>
                copy === COPY_MID ? (
                  <li
                    key={i}
                    className="flex h-[calc(var(--u-names)*21)] origin-left items-center"
                  >
                    <button
                      type="button"
                      data-row={i}
                      className="cursor-pointer font-pixel text-pixel font-bold tracking-[0.02em] whitespace-nowrap text-black uppercase transition-colors duration-300 hover:text-accent focus-visible:text-accent focus-visible:underline focus-visible:decoration-2 focus-visible:underline-offset-4 focus-visible:outline-none"
                    >
                      <span className="block [text-box:trim-both_cap_alphabetic]">
                        {p.name}
                      </span>
                    </button>
                  </li>
                ) : (
                  // The loop's run-on above and below: for show (and click).
                  <li
                    key={`${copy}-${i}`}
                    aria-hidden
                    className="flex h-[calc(var(--u-names)*21)] origin-left items-center"
                  >
                    <span
                      data-row={i}
                      className="block cursor-pointer font-pixel text-pixel font-bold tracking-[0.02em] whitespace-nowrap text-black uppercase transition-colors duration-300 [text-box:trim-both_cap_alphabetic] hover:text-accent"
                    >
                      {p.name}
                    </span>
                  </li>
                ),
              ),
            )}
          </ol>
          {/* Soft blur towards the top and bottom (on top of the fade):
              two steps a side, stronger further out, each fading in */}
          {(["top", "bottom"] as const).map((side) => (
            <span
              key={side}
              aria-hidden
              className={`pointer-events-none absolute inset-x-0 h-[42%] [.lite_&]:hidden ${side === "top" ? "top-0" : "bottom-0"}`}
            >
              <span
                className="absolute inset-0 backdrop-blur-[calc(var(--u)*1.2)]"
                style={{
                  maskImage: `linear-gradient(to ${side}, transparent, #000 55%)`,
                  WebkitMaskImage: `linear-gradient(to ${side}, transparent, #000 55%)`,
                }}
              />
              <span
                className="absolute inset-0 backdrop-blur-[calc(var(--u)*3)]"
                style={{
                  maskImage: `linear-gradient(to ${side}, transparent 40%, #000 90%)`,
                  WebkitMaskImage: `linear-gradient(to ${side}, transparent 40%, #000 90%)`,
                }}
              />
            </span>
          ))}
          <span
            aria-hidden
            className="pointer-events-none absolute -inset-0.5 hidden [.lite_&]:block"
            style={{ backgroundImage: VEIL }}
          />
        </div>

        {/* Minimap (Figma 62:3250): the projects' squares, 21 from the
            right edge. Click one to go there; the names
            list does this for keyboards and screen readers. Narrow panels:
            across the top, centred, 8 down, on clear glass (covers pass under), 86×22: only a hint. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-[calc(var(--u)*21)] z-[2] flex items-center narrow:inset-x-0 narrow:top-2 narrow:bottom-auto narrow:justify-center"
        >
          <div
            data-enter
            className="pointer-events-auto narrow:rounded-full narrow:bg-white/25"
          >
            <div className="relative h-[calc(var(--u)*176)] w-5 narrow:h-5.5 narrow:w-[86px]">
              {Array.from({ length: DOTS }, (_, j) => (
                <span
                  key={j}
                  data-dot
                  className="absolute top-1/2 left-1/2 size-4 cursor-pointer rounded-[calc(var(--u)*4)] [corner-shape:squircle] transition-[filter] duration-200 will-change-transform hover:brightness-110 narrow:before:absolute narrow:before:-inset-x-1.5 narrow:before:-inset-y-6"
                />
              ))}
            </div>
          </div>
        </div>

        {/* Which project, of how many, and its year (Figma 68:3922):
            "02" then, beside it, "/05" with the year right under it, all in
            the year's face and size.
            Between the names and the strip, on the centre line, 112 clear
            of the active cover (as the intro on the other side) at its
            Figma width (48). Held by its left edge: when the figures change
            width only "/05" shifts; the year stands on its own line, at a
            fixed place (the width of "02"). Narrow panels: the bottom left
            corner instead, 16 in and up. (Placed by its wrapper, without
            transforms: GSAP animates the inner one and would keep the
            desktop's centring after a resize.) */}
        <div className="pointer-events-none absolute inset-y-0 left-[calc(50%-var(--u)*210-var(--beside)-max(var(--u)*53,46px))] z-[2] flex items-center narrow:bottom-4 narrow:left-4 narrow:items-end">
          <div
            data-enter
            className="flex flex-col items-start gap-[calc(var(--u)*4)] whitespace-nowrap"
          >
            <span className="flex items-start">
              <span
                data-count
                className="font-ui text-[max(12px,calc(var(--u)*14))] narrow:text-[12px] leading-[1.4] tracking-[0.02em] tabular-nums text-black [text-box:trim-both_cap_alphabetic]"
              >
                {String((FEATURED % projects.length) + 1).padStart(2, "0")}
              </span>
              <span className="font-ui text-[max(12px,calc(var(--u)*14))] narrow:text-[12px] leading-[1.4] tracking-[0.02em] tabular-nums text-black/30 [text-box:trim-both_cap_alphabetic]">
                /{String(projects.length).padStart(2, "0")}
              </span>
            </span>
            <span
              data-year
              className="ml-[max(13.3px,calc(var(--u)*15.2))] narrow:ml-[13.3px] font-ui text-[max(12px,calc(var(--u)*14))] narrow:text-[12px] leading-[1.4] tracking-[0.02em] text-black [text-box:trim-both_cap_alphabetic]"
            >
              {yearOf(FEATURED)}
            </span>
          </div>
        </div>

        {/* Bottom corners (Figma 68:3906, 68:3933), 20 in and 16 up,
            Instrument Sans Medium 14: "Scroll down" (40%) on the left, the
            link to all projects on the right — no arrow at rest; on hover
            its underline runs again from the left and the arrow draws in
            (and undraws when the mouse leaves). Narrow panels: the counter
            takes the left corner, the link the right one, 16 in, no arrow
            (its touch area runs 16 past it all round). */}
        <p
          data-enter
          className="pointer-events-none absolute bottom-[calc(var(--u)*16)] left-[calc(var(--u)*20)] z-[2] m-0 font-ui text-[max(12px,calc(var(--u)*14))] leading-[1.2] font-medium tracking-[-0.01em] text-black/40 narrow:hidden"
        >
          Scroll down
        </p>
        <Link
          href={allProjects}
          data-enter
          onClick={(e) => leave(e, allProjects)}
          className="group absolute right-[calc(var(--u)*20)] bottom-[calc(var(--u)*16)] z-[2] flex items-center gap-[calc(var(--u)*6)] narrow:right-4 narrow:bottom-4 narrow:text-[14px] narrow:leading-[1.3] narrow:tracking-[-1px] narrow:before:absolute narrow:before:-inset-4 font-ui text-[max(12px,calc(var(--u)*14))] leading-[1.2] font-medium tracking-[-0.01em] text-black outline-none focus-visible:text-accent"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden
            className="size-[max(20px,calc(var(--u)*24))] narrow:hidden"
          >
            <path
              d="M4 12h16M14 6l6 6-6 6"
              pathLength={1}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="transition-[stroke-dashoffset] duration-500 ease-out [stroke-dasharray:1] [stroke-dashoffset:1] group-hover:[stroke-dashoffset:0] group-focus-visible:[stroke-dashoffset:0]"
            />
          </svg>
          <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:100%_1px] bg-[position:0_100%] bg-no-repeat pb-[0.08em] group-hover:animate-[underline-run_0.7s_ease-in-out] group-focus-visible:animate-[underline-run_0.7s_ease-in-out]">
            All projects
          </span>
        </Link>

        {/* The project's intro (Figma 62:3297): 112 clear of the
            active cover (as the counter on the other side), 14, two lines at
            most (closer on small screens: see --beside) */}
        <p
          data-intro
          data-enter
          data-for={FEATURED % projects.length}
          className="pointer-events-none absolute top-1/2 left-[calc(50%+var(--u)*210+var(--beside))] z-[2] m-0 w-(--intro) text-balance -translate-y-1/2 font-ui text-[max(12px,calc(var(--u)*14))] leading-[1.2] font-medium tracking-[-0.01em] text-black/60 narrow:hidden"
        >
          {tie(reel[FEATURED].short)}
        </p>

        {/* Narrow panels (phones, tablets) have no room for the list: the
            name of the project in the middle, in a pill on its cover. (Plain
            fills here and behind the squares above: a backdrop blur over
            the moving covers flickers on iOS.) */}
        <p className="pointer-events-none absolute top-1/2 left-1/2 z-[2] flex h-10 max-w-[calc(100%-2rem)] -translate-1/2 items-center gap-3 rounded-full bg-white/90 px-5 whitespace-nowrap text-black wide:hidden">
          <span
            data-name
            // (room above the caps, or truncating cuts Vietnamese accents off)
            className="-my-2 truncate py-2 font-pixel text-pixel font-medium uppercase [text-box:trim-both_cap_alphabetic]"
          />
        </p>

        {detail !== null && (
          <WorkDetail
            index={detail}
            onClose={() => ctl.current.close()}
            onNext={(i) => ctl.current.swap(i)}
          />
        )}
      </div>

      {/* Scroll length, and one snap point per project */}
      <div
        aria-hidden
        style={{
          height: `calc(${LAPS * reel.length - 1} * ${STEP} * var(--u))`,
        }}
      />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0">
        {Array.from({ length: LAPS * reel.length }, (_, i) => (
          <div
            key={i}
            className="absolute inset-x-0 h-px snap-start"
            style={{ top: `calc(${i} * ${STEP} * var(--u))` }}
          />
        ))}
      </div>
    </>
  );
}
