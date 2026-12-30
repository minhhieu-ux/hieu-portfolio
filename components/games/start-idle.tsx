"use client";

import { useEffect } from "react";
import { HomeBuddy } from "@/components/illustrations/home-buddy";
import { Toy } from "@/components/toy";
import { useBound } from "@/lib/leave";
import { peeking, unpeek, usePeek } from "@/lib/peek";
import { usePage } from "@/lib/study-url";
import type { SceneName } from "@/lib/toy/messages";
import { useWorkAside } from "@/lib/work-open";

const SCENES: Record<string, SceneName> = {
  "/about": "about",
  "/gallery": "gallery",
};

// The idle screen of the sidebar game card: Hiếu as a 3D toy, doing what the
// page is about (Work: at his desk; a case study: over it with a magnifying
// glass; About: waving; Gallery: juggling). With the mouse on a menu item
// he's already at that page's, on "Start game" off to the beanbag with a
// controller, on the record player listening, coffee in hand (lib/peek.ts).
// "Start game" is 20 from the bottom (Figma
// 137:9999): a raised pill in the page's grey, 42 high, its label the menu's
// (at least 36 and 12px). The
// button is marked `data-start`, so GameShell starts the game when it's
// pressed.
export function StartIdle() {
  const page = usePage();
  const study = useWorkAside();
  const bound = useBound(page);
  const peek = usePeek();
  // (a game starts: the button goes without the mouse leaving it)
  useEffect(() => () => unpeek("play"), []);
  // The page it's about: pointed at, on the way to, or here.
  const about = peek ?? bound;
  const scene =
    about === "play" || about === "music"
      ? about
      : study && !about
        ? "study"
        : (SCENES[about ?? page] ?? "work");
  return (
    <>
      <Toy
        scene={scene}
        className="absolute inset-x-0 top-9 bottom-[calc(max(36px,var(--u)*42)+var(--u)*20)]"
        fallback={
          <HomeBuddy className="pointer-events-none absolute top-[calc(50%+var(--u)*25.5)] left-1/2 aspect-[34/20] w-[calc(220*var(--u))] -translate-1/2" />
        }
      />
      <button
        type="button"
        data-start
        aria-label="Start game"
        {...peeking("play")}
        className="absolute bottom-5 left-1/2 flex h-[max(36px,calc(var(--u)*42))] -translate-x-1/2 cursor-pointer items-center rounded-full bg-background px-[max(18px,calc(var(--u)*21))] text-black shadow-neu transition-[color,box-shadow] duration-300 outline-none hover:text-accent focus-visible:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:shadow-neu-pressed"
      >
        <span className="block font-pixel text-pixel leading-none font-medium tracking-[0.02em] whitespace-nowrap uppercase [text-box:trim-both_cap_alphabetic]">
          Start game
        </span>
      </button>
    </>
  );
}
