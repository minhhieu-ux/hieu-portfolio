"use client";

import { useLayoutEffect, useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { arriving, slideIn } from "@/lib/leave";
import { whenLoaded } from "@/lib/preload";
import { useSmoothTouch } from "@/lib/smooth-touch";

// What one page shows in the right-hand panel. The panel's frame (the raised
// card) lives in app/(site)/layout.tsx and stays put across pages; this is
// only its content, which remounts per page and fades in — no movement, no
// scale. It fills the frame and is the only thing that scrolls on desktop.
//
// It animates itself, never from the layout: it belongs to the page segment,
// which can hydrate after the layout.
export function Panel({
  children,
  className = "",
  label,
}: {
  children?: React.ReactNode;
  className?: string;
  label: string;
}) {
  const ref = useRef<HTMLElement>(null);
  useSmoothTouch(ref);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // A page kept by the router (cacheComponents) comes back with the same
      // DOM it left with: drop what its way out (lib/leave.ts) left on it —
      // blur, shift, shrink — before it comes in again.
      gsap.set(ref.current, { clearProps: "filter,transform" });

      // Hidden by CSS until here (see .js [data-reveal] in globals.css).
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(ref.current, { autoAlpha: 1 });
      });

      mm.add(MOTION_OK, () => {
        // (phones and tablets: it slides in, below)
        if (arriving()) return void gsap.set(ref.current, { autoAlpha: 1 });
        // A quick fade: each page plays its own entrance inside (after the
        // preloader, on the first load).
        const tween = gsap.fromTo(
          ref.current,
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.4, ease: "power1.out", paused: true },
        );
        return whenLoaded(() => tween.play());
      });

      return () => mm.revert();
    },
    { scope: ref },
  );

  // Phones and tablets: in from the side, as the last page goes out the other
  // (lib/leave.ts). Not in useGSAP: the slide moves the last page too, and
  // this page's revert, on leaving, would put its old styles back on it.
  useLayoutEffect(() => {
    if (arriving() && ref.current) return slideIn(ref.current);
  }, []);

  return (
    <section
      ref={ref}
      data-reveal
      aria-label={label}
      className={`absolute inset-0 overflow-x-hidden overflow-y-auto lg:overscroll-contain ${className}`}
    >
      {children}
    </section>
  );
}
