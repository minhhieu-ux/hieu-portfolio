"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

// Fades each page in on navigation. The page title adds its own char reveal.
// Hidden by CSS until GSAP runs (see .js [data-reveal] in globals.css).
export function PageTransition({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(ref.current, { autoAlpha: 1 });
      });
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          ref.current,
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.5, ease: "power1.out" },
        );
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <div ref={ref} data-reveal className="flex flex-1 flex-col">
      {children}
    </div>
  );
}
