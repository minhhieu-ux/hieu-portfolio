"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { arriving } from "@/lib/leave";
import { whenLoaded } from "@/lib/preload";

// A page's way in (About): the picture marked [data-rise] is revealed as
// GSAP demos do — inside its frame (corners fixed from the start) the
// picture slides up from the foot, settling from a zoom — and every line marked
// [data-flip] flips up into place after it, top to bottom, one after
// another — as the case study's info card does on Work. Hovered, the
// picture sways after the pointer as Work's covers do: up 6%, tilting (up
// to 5°) and drifting (up to 9) towards it, settling back on leaving.
const SWAY_ZOOM = 1.06;
const SWAY_TILT = 5; // deg, at the edge
const SWAY_SHIFT = 9; // Figma px, at the edge
export function Reveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const root = ref.current;
        if (!root) return;
        const rise = gsap.utils.toArray<HTMLElement>("[data-rise]", root);
        const lines = gsap.utils.toArray<HTMLElement>("[data-flip]", root);
        const tl = gsap.timeline({
          paused: true,
          defaults: { overwrite: "auto" },
        });
        if (rise.length) {
          // A mask reveal: the frame (its corners set from the start) stays
          // put; what's inside slides up through it from the foot, the
          // image settling from a zoom.
          const inner = rise.map((el) => el.firstElementChild);
          tl.fromTo(
            inner,
            { yPercent: 100 },
            { yPercent: 0, duration: 1.3, ease: "power4.inOut" },
            0,
          ).fromTo(
            inner.map((el) => el?.firstElementChild ?? null),
            { yPercent: -30, scale: 1.3 },
            { yPercent: 0, scale: 1, duration: 1.6, ease: "power4.inOut" },
            0,
          );
        }
        if (lines.length)
          tl.fromTo(
            lines,
            {
              autoAlpha: 0,
              y: 18,
              rotationX: -75,
              transformPerspective: 500,
              transformOrigin: "50% 100%",
            },
            {
              autoAlpha: 1,
              y: 0,
              rotationX: 0,
              duration: 0.8,
              ease: "expo.out",
              stagger: 0.03,
            },
            0.45,
          );
        // (sliding in, on a phone: already under way, never an empty page)
        return whenLoaded(() => tl.play(arriving() ? 0.45 : 0));
      });
      mm.add(`${MOTION_OK} and (hover: hover)`, () => {
        const root = ref.current;
        if (!root) return;
        const pics = gsap.utils.toArray<HTMLElement>("[data-rise]", root);
        const offs = pics.map((pic) => {
          const move = (e: PointerEvent) => {
            if (e.pointerType !== "mouse") return;
            const r = pic.getBoundingClientRect();
            const u =
              parseFloat(getComputedStyle(pic).getPropertyValue("--u")) || 1;
            const nx = gsap.utils.clamp(
              -1,
              1,
              ((e.clientX - r.left) / r.width) * 2 - 1,
            );
            const ny = gsap.utils.clamp(
              -1,
              1,
              ((e.clientY - r.top) / r.height) * 2 - 1,
            );
            gsap.to(pic, {
              scale: SWAY_ZOOM,
              x: nx * SWAY_SHIFT * u,
              y: ny * SWAY_SHIFT * u,
              rotationY: nx * SWAY_TILT,
              rotationX: -ny * SWAY_TILT,
              transformPerspective: 900,
              duration: 0.6,
              ease: "power3.out",
              overwrite: "auto",
            });
          };
          const leave = () =>
            gsap.to(pic, {
              scale: 1,
              x: 0,
              y: 0,
              rotationX: 0,
              rotationY: 0,
              duration: 0.8,
              ease: "power3.out",
              overwrite: "auto",
            });
          pic.addEventListener("pointermove", move);
          pic.addEventListener("pointerleave", leave);
          return () => {
            pic.removeEventListener("pointermove", move);
            pic.removeEventListener("pointerleave", leave);
          };
        });
        return () => offs.forEach((off) => off());
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
