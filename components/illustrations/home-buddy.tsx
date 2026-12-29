"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

// Home illustration — the orange buddy with a coffee and a laptop, redrawn
// as pixel art (16 px cells of the 736 px source → a 46×46 grid). It sits in
// the middle of the sidebar card.
//
// Motion: the eyes blink once every 3 s, and the three steam pixels above the
// cup rise a cell at a time and fade, one after another.

const TOP = 12; // first row of ART in the 46×46 grid
// The viewBox hugs the drawing (cols 5–38, rows 12–31, steam included) so
// the box's bottom edge is the drawing's bottom edge.
const VIEW = { x: 5, y: 12, w: 34, h: 20 };

// . empty · o body · d body shade · D deep shade · c cup · t cup shade
// b coffee · L laptop · G laptop edge · w laptop logo
const ART = [
  "...............doooooooooooooooo..............",
  "..............doooooooooooooooooo.............",
  ".............ddoooooooooooooooooo.............",
  ".............ddoooooooooooooooooo.............",
  ".............ddoooooooooooooooooo.............",
  ".............ddoooooooooooooooooo.............",
  "......cccc...ddoooooooooooooooooo.............",
  ".....cbbbbcddddoooooooooooooooooo.............",
  ".....tbbbbcddddooooooooooooooooooo............",
  ".....tcccccdoddooooooooooooooooooooo..........",
  ".....tcccccdoddooooooooooooooooooooo..........",
  ".....tcccccddddooooooooooooooooooooo..........",
  "......tccct..ddooooooooooooGGGGGGGGGGGG.......",
  ".......ttt...ddoooooooooooGLLLLLLLLLLLL.......",
  ".............ddoooooooooooLLLLLLLLLLLL........",
  ".............DdddooddddddLLLLLwLLLLLLL........",
  "..............dd.oo.DD.d.LLLLLLLwLLLL.........",
  "..............d..oo.DD..LLLLLLLwLLLLL.........",
  ".................d....LLLLLLLLLLLLLLL.........",
  ".......................LLLLLLLLLLLLL..........",
];

const COLORS: Record<string, string> = {
  o: "#F5845B",
  d: "#D9643F",
  D: "#BD4C31",
  c: "#FBEBD6",
  t: "#DDB284",
  b: "#4B2619",
  L: "#1F1F1F",
  G: "#3B3B3B",
  w: "#EDEDED",
};
const EYE = "#141414";
const STEAM = "#EFC796";

// Merge each row into horizontal runs: far fewer rects than one per cell.
const RUNS = ART.flatMap((row, r) => {
  const runs: { x: number; y: number; w: number; fill: string }[] = [];
  let c = 0;
  while (c < row.length) {
    const ch = row[c];
    let end = c;
    while (end + 1 < row.length && row[end + 1] === ch) end++;
    if (ch !== ".") runs.push({ x: c, y: TOP + r, w: end - c + 1, fill: COLORS[ch] });
    c = end + 1;
  }
  return runs;
});

// Happy "^ ^" eyes, and the closed line shown for a blink.
const EYES_OPEN = [
  [18, 16, 2], [17, 17, 1], [20, 17, 1],
  [26, 16, 2], [25, 17, 1], [28, 17, 1],
] as const;
const EYES_SHUT = [
  [17, 17, 4],
  [25, 17, 4],
] as const;
// Steam: three pixels in a zigzag above the cup.
const STEAM_DOTS = [
  [7, 14],
  [9, 15],
  [7, 16],
] as const;

/** The buddy as a pixel bitmap, empty-handed (no cup, no laptop): the brick
 *  breaker's hero where there's no 3D. In a box of the 3D hero's shape. */
let bitmap: HTMLCanvasElement | null = null;
export function buddyBitmap() {
  if (bitmap) return bitmap;
  const canvas = document.createElement("canvas");
  canvas.width = 24;
  canvas.height = 30;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const rect = (x: number, y: number, w: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x - 12, y - TOP, w, 1);
  };
  ART.forEach((row, r) =>
    [...row].forEach((ch, x) => {
      const body = "odD".includes(ch) || ("LGw".includes(ch) && r < 16);
      if (body && x >= 13 && x < 34)
        rect(x, TOP + r, 1, COLORS["odD".includes(ch) ? ch : "o"]);
    }),
  );
  for (const [x, y, w] of EYES_OPEN) rect(x, y, w, EYE);
  return (bitmap = canvas);
}

const BLINK_EVERY = 3; // s
const BLINK_FOR = 0.14; // s
const STEAM_CYCLE = 1.8; // s for one pixel to rise and fade

export function HomeBuddy({ className }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        // Blink: eyes shut for a beat at the end of every 3 s.
        gsap
          .timeline({ repeat: -1 })
          .set("[data-eyes-open]", { autoAlpha: 0 }, BLINK_EVERY - BLINK_FOR)
          .set("[data-eyes-shut]", { autoAlpha: 1 }, BLINK_EVERY - BLINK_FOR)
          .set("[data-eyes-open]", { autoAlpha: 1 }, BLINK_EVERY)
          .set("[data-eyes-shut]", { autoAlpha: 0 }, BLINK_EVERY);

        // Steam: each pixel appears, climbs two cells in whole-cell steps
        // (keeps the pixel look), then fades. Offset by a third of a cycle
        // so there's always a wisp in the air.
        gsap.utils.toArray<SVGRectElement>("[data-steam]").forEach((dot, i) => {
          gsap
            .timeline({ repeat: -1 })
            .set(dot, { y: 1, autoAlpha: 0 }, 0)
            .set(dot, { y: 0, autoAlpha: 1 }, STEAM_CYCLE * 0.15)
            .set(dot, { y: -1 }, STEAM_CYCLE * 0.45)
            .set(dot, { y: -2, autoAlpha: 0.6 }, STEAM_CYCLE * 0.75)
            .set(dot, { autoAlpha: 0 }, STEAM_CYCLE * 0.95)
            .set(dot, {}, STEAM_CYCLE) // pad to a full cycle
            .progress(i / STEAM_DOTS.length);
        });
      });
    },
    { scope: ref },
  );

  return (
    <svg
      ref={ref}
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="Pixel buddy sipping coffee at a laptop"
      className={className}
    >
      {RUNS.map((r) => (
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
      <g data-eyes-open fill={EYE}>
        {EYES_OPEN.map(([x, y, w]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={w} height={1} />
        ))}
      </g>
      <g data-eyes-shut fill={EYE} visibility="hidden">
        {EYES_SHUT.map(([x, y, w]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={w} height={1} />
        ))}
      </g>
      {STEAM_DOTS.map(([x, y]) => (
        <rect key={`${x}-${y}`} data-steam x={x} y={y} width={1} height={1} fill={STEAM} />
      ))}
    </svg>
  );
}
