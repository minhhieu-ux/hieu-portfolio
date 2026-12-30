"use client";

import { allProjects } from "@/lib/site";
import { useWorkAside, useWorkFoot } from "@/lib/work-open";
import { usePage } from "@/lib/study-url";

// The right-hand panel's frame (the raised card). Bare — no shadow, the
// content straight on the page's grey — on the Gallery, All projects and while a Work
// case study is open: there the pictures are the frame. The frame comes
// back once the study's foot is in view: the foot fills the panel's edges,
// so it reads as a card lined up with the sidebar's. On phones and tablets
// About is cards of its own (the dials, its words), so there the
// frame is only the space they scroll in, cut at its top (--cards-clip), so
// the gap under the bar stays clear. There, too, the page keeps its
// height (--panel-h) while the open menu shortens the frame.
//
// Below lg, wherever there's no frame to see, its round corners are four
// small pieces of the page's grey laid over a square panel. Clipping to a
// rounded shape makes the GPU draw the whole panel twice, every frame of a
// scroll: too much for many Android phones.
const CORNERS = [
  "top-0 left-0",
  "top-0 right-0",
  "bottom-0 left-0",
  "right-0 bottom-0",
];

export function PanelFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePage();
  const study = useWorkAside();
  const foot = useWorkFoot();
  const bare =
    pathname === "/gallery" || (study ? !foot : pathname === allProjects);
  // Below lg Work is a list, as All projects: no frame round it either.
  // It's cut 2 short, inside the solid end of the fade over it: on screens of
  // an odd density a row of the pictures' pixels slips out under it otherwise.
  // Its foot is square: rounded, the pictures' edge shows as a hairline through
  // the fade over it (work-search.tsx).
  const list = pathname === "/" && !foot;
  const fades = !study && (pathname === "/" || pathname === allProjects);
  const cards = pathname === "/about";
  const square = bare || list || cards;
  const look = {
    "data-bare": bare || undefined,
    "data-list": list || undefined,
    "data-fades": fades || undefined,
    "data-cards": cards || undefined,
    "data-square": square || undefined,
  };
  return (
    // The card and its shadow, then what cuts the page to its shape: on one
    // element Safari cuts the shadow off too (globals.css, `neu`).
    <div
      data-card
      {...look}
      className="neu relative min-h-0 flex-1 transition-shadow duration-500 data-bare:shadow-none max-lg:data-list:shadow-none max-lg:data-square:rounded-none max-lg:data-cards:shadow-none lg:flex-none"
    >
      <div
        data-site-panel
        {...look}
        className="@container absolute inset-0 overflow-clip rounded-[inherit] [corner-shape:inherit] max-lg:data-fades:[clip-path:inset(0_0_2px)] max-lg:data-cards:overflow-visible max-lg:data-cards:[clip-path:var(--cards-clip)] max-lg:[&>section]:bottom-auto max-lg:[&>section]:h-[var(--page-h,var(--panel-h))] max-lg:[&>[role=dialog]]:bottom-auto max-lg:[&>[role=dialog]]:h-(--panel-h) "
      >
        {children}
        {square &&
          CORNERS.slice(0, fades ? 2 : 4).map((at) => (
            <span
              key={at}
              aria-hidden
              data-corner
              className={`pointer-events-none absolute z-20 size-[calc(var(--r-card)*1px)] overflow-clip lg:hidden ${at}`}
            >
              <span
                className={`absolute size-[300%] rounded-card shadow-[0_0_0_20px_var(--background)] ${at}`}
              />
            </span>
          ))}
      </div>
    </div>
  );
}
