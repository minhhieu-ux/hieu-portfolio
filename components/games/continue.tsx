import {
  type Ref,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useState,
} from "react";
import { play } from "@/lib/sound";

// A lost game's question, as an arcade cabinet asks it: CONTINUE, YES or NO,
// with an arrow at the one that's chosen. The letters are drawn in pixels,
// like the games. No answer for a while, and it's NO.

/** Five pixels high. */
const GLYPHS: Record<string, string[]> = {
  C: [".###", "#...", "#...", "#...", ".###"],
  O: [".##.", "#..#", "#..#", "#..#", ".##."],
  N: ["#..#", "##.#", "#.##", "#..#", "#..#"],
  T: ["###", ".#.", ".#.", ".#.", ".#."],
  I: ["###", ".#.", ".#.", ".#.", "###"],
  U: ["#..#", "#..#", "#..#", "#..#", ".##."],
  E: ["####", "#...", "###.", "#...", "####"],
  Y: ["#.#", "#.#", ".#.", ".#.", ".#."],
  S: [".###", "#...", ".##.", "...#", "###."],
  ">": ["#..", "##.", "###", "##.", "#.."],
};

/** `word` in pixels, each `em / 5` wide: as high as the text's size. */
function Pixels({ word }: { word: string }) {
  let x = 0;
  let d = "";
  for (const letter of word) {
    const rows = GLYPHS[letter];
    rows.forEach((row, y) =>
      // (a run of pixels is one piece: no seams between them)
      [...row.matchAll(/#+/g)].forEach(
        (run) =>
          (d += `M${x + run.index} ${y}h${run[0].length}v1h-${run[0].length}z`),
      ),
    );
    x += rows[0].length + 1;
  }
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${x - 1} 5`}
      fill="currentColor"
      shapeRendering="crispEdges"
      className="block h-[1em] w-auto"
    >
      <path d={d} />
    </svg>
  );
}

export type ContinueApi = {
  /** The arrow to YES or NO. */
  point: (yes: boolean) => void;
  /** Takes the one it's at. */
  take: () => void;
};

const WAITS = 10; // s

export function Continue({
  ref,
  onYes,
  onNo,
}: {
  ref: Ref<ContinueApi>;
  onYes: () => void;
  onNo: () => void;
}) {
  const [yes, setYes] = useState(true);
  // (`signs`: any sign from the player, and the wait starts again)
  const [signs, sign] = useState(0);
  const leave = useEffectEvent(onNo);
  useEffect(() => {
    const id = window.setTimeout(() => leave(), WAITS * 1000);
    return () => window.clearTimeout(id);
  }, [signs]);
  const answer = (to: boolean) => {
    setYes(to);
    sign((n) => n + 1);
  };
  useImperativeHandle(ref, () => ({
    point: (to) => {
      if (to !== yes) play("hover");
      answer(to);
    },
    take: () => (yes ? onYes() : onNo()),
  }));
  return (
    <div
      role="group"
      aria-label="Game over. Continue?"
      className="absolute top-1/2 left-1/2 z-10 flex -translate-1/2 flex-col items-center text-[max(20px,calc(var(--u)*25))] text-ink transition-opacity duration-300 starting:opacity-0"
    >
      <Pixels word="CONTINUE" />
      <div className="mt-[1.4em] flex text-[0.6em]">
        {(["YES", "NO"] as const).map((word) => {
          const on = yes === (word === "YES");
          return (
            <button
              key={word}
              type="button"
              aria-label={word === "YES" ? "Yes, play again" : "No, quit"}
              onPointerEnter={() => answer(word === "YES")}
              onFocus={() => answer(word === "YES")}
              onClick={word === "YES" ? onYes : onNo}
              className="relative cursor-pointer px-[1.7em] py-[0.9em] outline-none"
            >
              <span
                className={`absolute left-[0.6em] text-accent motion-safe:animate-[blink_1s_steps(1)_infinite] ${on ? "" : "invisible"}`}
              >
                <Pixels word=">" />
              </span>
              <Pixels word={word} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
