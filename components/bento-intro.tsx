"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { buddy } from "@/lib/buddy";

// First-load entrance for the shell: sidebar cards rise in one after another.
// Runs once, since the (site) layout persists across navigations.
// Only targets [data-card] elements rendered by the layout itself (the
// sidebar). The page panel animates on its own — see components/panel.tsx.
// Transforms + autoAlpha only.
// Phones and tablets, while Hiếu walks in (components/mobile-buddy.tsx): no header;
// it comes down as he goes out at the top.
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
        if (buddy.phase() === "wait") {
          const bar = gsap.utils.toArray("[data-top] [data-card]", ref.current);
          gsap.set(bar, { autoAlpha: 0 });
          const off = buddy.subscribe(() => {
            off();
            gsap.fromTo(
              bar,
              { autoAlpha: 0, y: -24 },
              {
                autoAlpha: 1,
                y: 0,
                stagger: 0.06,
                duration: 0.9,
                ease: "expo.out",
                // (at once, when he's cut short)
                delay: buddy.phase() === "lift" ? 0.7 : 0,
              },
            );
          });
          return () => {
            off();
            gsap.killTweensOf(bar);
          };
        }
        gsap.from("[data-card]", {
          autoAlpha: 0,
          y: 24,
          scale: 0.98,
          stagger: 0.06,
          duration: 1.2,
          ease: "expo.out",
        });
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
