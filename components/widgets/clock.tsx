"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { onScreen } from "@/lib/on-screen";
import dial from "@/public/images/home/dial.svg";

// Working wall clock from the Home frame (19:1332, "Frame 14", 200×200).
// The raised dial is the Figma asset; the 12 hour ticks (12/3/6/9 in black,
// the rest grey), the hands, the centre pin and the date/day labels are code. Everything is placed in % of
// the 200 box (and text in cqw), so it scales with the widget card.
//
// Shows the owner's local time (Vietnam, UTC+7, no DST).
// Hover: the hands sweep once round the face, landing back on the time
// (not with reduced motion).
const TZ_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

// Hand lengths from the Figma vectors (Home 24:1602; centre 100,100 of the
// 200 box).
const MINUTE_LEN = 65.5;
const HOUR_LEN = 44;
const SECOND_LEN = 65;
// Pose drawn in Figma (≈ 6:57:08), used until the client takes over.
const POSE = { hour: 210.4, minute: 345.2, second: 49.8 };
// Date and day sit the same gap in from the 9 and 3 o'clock ticks (which
// end 20 from the edge of the 200 box): 12 of 200.
const LABEL_IN = "16%";
const SWEEP_TIME = 1.2; // s for the hover sweep

// Hour ticks, measured from the reference (radius from the centre, of 100).
const TICKS = Array.from({ length: 12 }, (_, i) => {
  const major = i % 3 === 0; // 12, 3, 6, 9
  return { angle: i * 30, major, from: major ? 80 : 83, to: major ? 92 : 91.3 };
});

// Position it from outside (e.g. `absolute …`): it fills that box.
export function Clock({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const hourRef = useRef<SVGSVGElement>(null);
  const minuteRef = useRef<SVGSVGElement>(null);
  const secondRef = useRef<SVGSVGElement>(null);
  // Date/day are client-only so server and client HTML always match.
  const [date, setDate] = useState<{ day: string; date: string } | null>(null);

  useGSAP(() => {
    const smooth = window.matchMedia("(prefers-reduced-motion: no-preference)");
    let lastDate = "";
    const angles = [NaN, NaN, NaN];
    const sweep = { v: 0 }; // extra turn of every hand, degrees

    const update = () => {
      const now = new Date(Date.now() + TZ_OFFSET_MS); // read the UTC fields
      const s =
        now.getUTCSeconds() +
        (smooth.matches ? now.getUTCMilliseconds() / 1000 : 0);
      const m = now.getUTCMinutes() + s / 60;
      const h = (now.getUTCHours() % 12) + m / 60;
      // Each hand is its own layer, turned by a CSS transform: the
      // compositor moves it, nothing is repainted. Only touched when it
      // actually moves (a tenth of a degree).
      const turn = (el: SVGSVGElement | null, deg: number, i: number) => {
        const v = Math.round(deg * 10) / 10;
        if (!el || angles[i] === v) return;
        angles[i] = v;
        el.style.transform = `rotate(${v}deg)`;
      };
      turn(hourRef.current, h * 30 + sweep.v, 0);
      turn(minuteRef.current, m * 6 + sweep.v, 1);
      turn(secondRef.current, s * 6 + sweep.v, 2);

      const key = `${now.getUTCDay()}-${now.getUTCDate()}`;
      if (key !== lastDate) {
        lastDate = key;
        setDate({ day: DAYS[now.getUTCDay()], date: String(now.getUTCDate()) });
      }
    };

    update();
    const el = ref.current;
    // Only runs while it can be seen (it scrolls away on phones).
    const off = el
      ? onScreen(el, (seen) => {
          gsap.ticker.remove(update);
          if (seen) gsap.ticker.add(update);
        })
      : () => {};

    const enter = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (!smooth.matches || gsap.isTweening(sweep)) return;
      // A whole turn for each hand: they land where they started.
      gsap.fromTo(
        sweep,
        { v: 0 },
        { v: 360, duration: SWEEP_TIME, ease: "expo.inOut" },
      );
    };
    el?.addEventListener("pointerenter", enter);
    return () => {
      off();
      gsap.ticker.remove(update);
      el?.removeEventListener("pointerenter", enter);
    };
  });

  return (
    <div
      ref={ref}
      className={`@container ${className}`}
      role="img"
      aria-label="Clock, Vietnam time"
    >
      {/* Raised dial: the SVG carries its own shadows, so it overhangs the
          200 box by 6/8 px like in Figma */}
      <Image
        src={dial}
        loading="eager" // above the fold on every page
        alt=""
        className="absolute top-[-4%] left-[-3%] h-[108%] w-[106%] max-w-none"
      />
      {date && (
        <>
          <span
            style={{ left: LABEL_IN }}
            className="absolute top-1/2 -translate-y-1/2 font-ui text-[max(10px,5cqw)] leading-none tracking-[-0.01em] text-black uppercase"
          >
            {date.date}
          </span>
          <span
            style={{ right: LABEL_IN }}
            className="absolute top-1/2 -translate-y-1/2 font-ui text-[max(10px,5cqw)] leading-none tracking-[-0.01em] text-black uppercase"
          >
            {date.day}
          </span>
        </>
      )}

      <svg
        viewBox="0 0 200 200"
        overflow="visible"
        className="absolute inset-0 size-full"
        aria-hidden
      >
        {/* Crown: the orange knob on the case, at 9 o'clock (4×14, x −3) */}
        <rect x="-3" y="93" width="4" height="14" fill="#FA5620" />
        {TICKS.map(({ angle, major, from, to }) => (
          <line
            key={angle}
            x1="100"
            y1={100 - from}
            x2="100"
            y2={100 - to}
            stroke={major ? "var(--foreground)" : "#BDBDBD"}
            strokeWidth="1"
            transform={`rotate(${angle} 100 100)`}
          />
        ))}
      </svg>
      {/* The hands, one layer each (see turn() above; the second hand in the
          accent), then the pin */}
      {(
        [
          [hourRef, HOUR_LEN, 2, "round", POSE.hour, "var(--foreground)"],
          [minuteRef, MINUTE_LEN, 2, "round", POSE.minute, "var(--foreground)"],
          [secondRef, SECOND_LEN, 1, "butt", POSE.second, "var(--accent)"],
        ] as const
      ).map(([handRef, len, width, cap, pose, color]) => (
        <svg
          key={len}
          ref={handRef}
          viewBox="0 0 200 200"
          overflow="visible"
          className="absolute inset-0 size-full will-change-transform"
          style={{ transform: `rotate(${pose}deg)` }}
          aria-hidden
        >
          <line
            x1="100"
            y1="100"
            x2="100"
            y2={100 - len}
            stroke={color}
            strokeWidth={width}
            strokeLinecap={cap}
          />
        </svg>
      ))}
      <svg
        viewBox="0 0 200 200"
        overflow="visible"
        className="absolute inset-0 size-full"
        aria-hidden
      >
        {/* Centre pin */}
        <circle
          cx="100"
          cy="100"
          r="2"
          fill="#fff"
          stroke="#FA5620"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}
