"use client";

import { useEffect, useRef } from "react";

// The small card in a corner of the panel, over the pictures (desktop): the
// case study's back (top left) and All projects' close (top right). The card
// phones and tablets have in their top bar (Figma 117:7285), 48 (36 at
// least), its corners in proportion, flat, as it lies on the pictures; 12 in.
// All projects' fades out as a project is pressed, and back in as it closes
// ([data-away] on the list, components/all-work.tsx).
// It goes up out of sight as you scroll down, and comes back as soon as you
// scroll up, or at the top. Pointed at, its icon is drawn again, stroke after
// stroke (draw-in, draw-back: globals.css).
const TOP = 24; // px from the top where it always shows
const AFTER = 8; // px of scrolling, one way, before it goes or comes back

/** The link's or button's own look. */
export const cornerCard =
  "group pointer-events-auto grid size-12 min-h-[36px] min-w-[36px] cursor-pointer place-items-center rounded-[calc(var(--radius-card)*0.8)] [corner-shape:squircle] bg-background text-black transition-colors duration-200 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Its icon, stroke by stroke: the path, when it starts (s), and whether it's
 *  drawn from its end. */
const ICONS = {
  back: [
    ["M17 9H1.8", 0],
    ["M5.86 3.93 1.5 8.28C1.17 8.62 1 8.79 1 9", 0.25, true],
    ["M5.86 14.07 1.5 9.72C1.17 9.38 1 9.21 1 9", 0.25, true],
  ],
  close: [
    ["m4 4 10 10", 0],
    ["M14 4 4 14", 0.25],
  ],
} as const;

export function CornerIcon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="size-[max(16px,calc(var(--u)*18))]"
    >
      {ICONS[name].map(([d, delay, back]) => (
        <path
          key={d}
          d={d}
          pathLength={1}
          strokeDasharray="1 2"
          style={{ animationDelay: `${delay}s` }}
          className={
            back
              ? "motion-safe:group-hover:animate-[draw-back_0.3s_ease-out_both]"
              : "motion-safe:group-hover:animate-[draw-in_0.35s_ease-in-out_both]"
          }
        />
      ))}
    </svg>
  );
}

/** First thing in what scrolls (the page's section, or the study). */
export function CornerCard({
  side,
  children,
}: {
  side: "left" | "right";
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const card = ref.current;
    const scroller = card?.closest("[role=dialog], section");
    if (!card || !scroller) return;
    card.removeAttribute("data-away");
    let from = scroller.scrollTop; // where the scroll last turned round
    const onScroll = () => {
      const top = scroller.scrollTop;
      const away = card.hasAttribute("data-away");
      if (away ? top > from : top < from) from = top; // on the same way
      if (top < TOP) card.removeAttribute("data-away");
      else if (Math.abs(top - from) > AFTER) {
        card.toggleAttribute("data-away", top > from);
        from = top;
      }
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="pointer-events-none sticky top-0 z-[12] h-0 max-lg:hidden">
      <div
        ref={ref}
        data-corner
        className={`absolute top-3 ${side === "left" ? "left-3" : "right-3"} transition-[translate,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none [&[data-away]:not(:has(:focus-visible))]:translate-y-[calc(-100%-var(--u)*16)] [&[data-away]:not(:has(:focus-visible))]:opacity-0 [[data-away]_&]:opacity-0 [[data-away]_&]:duration-150 [[data-away]_&]:*:pointer-events-none!`}
      >
        {children}
      </div>
    </div>
  );
}
