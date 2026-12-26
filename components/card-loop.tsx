"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { MOTION_OK } from "@/lib/gsap";
import type { Project } from "@/lib/work";

// All projects: the cards of some projects (`loop` in
// lib/work.ts) flick through a few of their pictures, then the cover again,
// for as long as the card is in view. A plain cut every 1.7 s, no motion. The
// cover itself stays underneath: it's what opens into the case study.
// Not while the list is being scrolled, nor before the next picture is
// decoded: a cut then would cost the scroll a frame.
// A card loads its pictures when it first comes into view. Reduced motion:
// just the cover, nothing else is loaded.
const EVERY = 1700; // ms a picture stays
const QUIET = 250; // ms since the last scroll
const STAGGER = 250; // ms between cards, so they don't all cut at once

export function CardLoop({
  loop,
  index,
  paused, // a case study is open: back to the cover, and wait
}: {
  loop: NonNullable<Project["loop"]>;
  index: number;
  paused: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false); // been in view: load the pictures
  const [at, setAt] = useState(-1); // the picture showing; -1: the cover

  useEffect(() => {
    const root = ref.current;
    if (!root || paused || !window.matchMedia(MOTION_OK).matches) return;
    let seen = false;
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen) setNear(true);
    });
    io.observe(root);
    let now = -1;
    let gone = false;
    let moved = -QUIET;
    const list = root.closest("section");
    const onScroll = () => void (moved = performance.now());
    list?.addEventListener("scroll", onScroll, { passive: true });
    const next = async () => {
      const to = now + 1 < loop.length ? now + 1 : -1;
      const img = root.querySelectorAll("img")[to];
      // Out of view, or still loading: this one stays a turn longer
      if (!seen || (to >= 0 && !(img?.complete && img.naturalWidth))) return;
      if (performance.now() - moved < QUIET) return;
      if (to >= 0) await img.decode().catch(() => {});
      if (gone) return;
      now = to;
      setAt(to);
    };
    let every = 0;
    const first = window.setTimeout(
      () => {
        next();
        every = window.setInterval(next, EVERY);
      },
      EVERY + ((index * STAGGER) % EVERY),
    );
    return () => {
      gone = true;
      list?.removeEventListener("scroll", onScroll);
      io.disconnect();
      window.clearTimeout(first);
      window.clearInterval(every);
      setAt(-1);
    };
  }, [paused, index, loop]);

  return (
    <span ref={ref} data-loop aria-hidden className="absolute inset-0 block">
      {near &&
        loop.map(([img, bg], k) => (
          <span
            key={k}
            className="absolute inset-0 block overflow-clip"
            style={{ visibility: k === at ? "inherit" : "hidden" }}
          >
            <Image
              src={img}
              alt=""
              fill
              loading="eager"
              decoding="sync" // no blank flash at the cut
              sizes="(min-width: 1024px) and (orientation: landscape) 25vw, (min-width: 640px) 50vw, 100vw"
              style={
                bg
                  ? { objectFit: "contain", backgroundColor: bg }
                  : { objectFit: "cover" }
              }
              className="transition-transform duration-700 ease-out group-hover:scale-[1.03] group-focus-visible:scale-[1.03]"
            />
          </span>
        ))}
    </span>
  );
}
