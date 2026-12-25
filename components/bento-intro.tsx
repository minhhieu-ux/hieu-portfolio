"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { whenLoaded } from "@/lib/preload";

// First-load entrance for the shell: sidebar cards rise in one after another.
// Runs once, since the (site) layout persists across navigations, as the
// preloader's curtain lifts (lib/preload.ts).
// Only targets [data-card] elements rendered by the layout itself (the
// sidebar). The page panel animates on its own — see components/panel.tsx.
// Transforms + autoAlpha only.
export function BentoIntro({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(ref.current, { autoAlpha: 1 });
      });

      mm.add(MOTION_OK, () => {
        gsap.set(ref.current, { autoAlpha: 1 });
        const tl = gsap.timeline({ paused: true }).from("[data-card]", {
          autoAlpha: 0,
          y: 24,
          scale: 0.98,
          stagger: 0.06,
          duration: 1.2,
          ease: "expo.out",
        });
        return whenLoaded(() => tl.play());
      });

      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <main ref={ref} data-reveal className={className}>
      {children}
    </main>
  );
}
