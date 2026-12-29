"use client";

import { useEffect, useRef, useState } from "react";
import { HomeBuddy } from "@/components/illustrations/home-buddy";
import { Toy } from "@/components/toy";
import { useBound } from "@/lib/leave";
import { usePage } from "@/lib/study-url";
import type { SceneName } from "@/lib/toy/messages";
import { useWorkAside } from "@/lib/work-open";

const SCENES: Record<string, SceneName> = {
  "/about": "about",
  "/gallery": "gallery",
};

// The idle screen of the sidebar game card: Hiếu as a 3D toy, doing what the
// page is about (Work: at his desk; a case study: over it with a magnifying
// glass; About: waving; Gallery: juggling), and, with the mouse on "Start
// game", off to the beanbag with a controller. "Start game" is 20 from the
// bottom (Figma 137:9999): a raised pill in the page's grey, 48 high, Sixrow
// Bold 16, tracking 2%. Its least size goes with the text's (14px). The
// button is marked `data-start`, so GameShell starts the game when it's
// pressed.
export function StartIdle() {
  const page = usePage();
  const study = useWorkAside();
  const bound = useBound(page);
  const [keen, setKeen] = useState(false);
  const wait = useRef(0);
  // (not for a mouse only passing by, nor back at once)
  const want = (on: boolean) => {
    window.clearTimeout(wait.current);
    wait.current = window.setTimeout(() => setKeen(on), on ? 120 : 500);
  };
  useEffect(() => () => window.clearTimeout(wait.current), []);
  return (
    <>
      <Toy
        scene={
          keen
            ? "play"
            : study && !bound
              ? "study"
              : (SCENES[bound ?? page] ?? "work")
        }
        className="absolute inset-x-0 top-9 bottom-[calc(max(36px,var(--u)*42)+var(--u)*20)]"
        fallback={
          <HomeBuddy className="pointer-events-none absolute top-[calc(50%+var(--u)*25.5)] left-1/2 aspect-[34/20] w-[calc(220*var(--u))] -translate-1/2" />
        }
      />
      <button
        type="button"
        data-start
        aria-label="Start game"
        onPointerEnter={() => want(true)}
        onPointerLeave={() => want(false)}
        onFocus={() => want(true)}
        onBlur={() => want(false)}
        className="absolute bottom-5 left-1/2 flex h-[max(36px,calc(var(--u)*42))] -translate-x-1/2 cursor-pointer items-center rounded-full bg-background px-[max(18px,calc(var(--u)*21))] text-black shadow-neu transition-[color,box-shadow] duration-300 outline-none hover:text-accent focus-visible:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:shadow-neu-pressed"
      >
        <span className="block font-pixel text-pixel leading-none font-medium tracking-[0.02em] whitespace-nowrap uppercase [text-box:trim-both_cap_alphabetic]">
          Start game
        </span>
      </button>
    </>
  );
}
