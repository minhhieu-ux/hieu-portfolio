"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { useNear } from "@/components/use-near";

// Orée's identity to play with, as a card of its case study: the O of the
// wordmark is an eye that follows the pointer (and looks about by itself),
// and the stickers can be dragged around. Everything but the stickers lets
// swipes through to the case study.

const LETTERS = [
  "M208.058 87C203.085 87 198.78 86.1642 195.143 84.4925C191.58 82.7481 188.611 80.4586 186.236 77.624C183.935 74.7168 182.19 71.4825 181.003 67.9211C179.889 64.3596 179.333 60.7256 179.333 57.0188C179.333 53.3847 179.889 49.787 181.003 46.2256C182.116 42.6642 183.823 39.4298 186.124 36.5225C188.425 33.6153 191.357 31.3258 194.92 29.6541C198.483 27.9098 202.677 27.0376 207.501 27.0376C212.697 27.0376 217.262 28.2005 221.196 30.5263C225.204 32.7794 228.322 36.1591 230.549 40.6654C232.85 45.099 234 50.6228 234 57.2368V60.6165H192.137C192.434 65.0501 193.955 68.8659 196.702 72.0639C199.448 75.2619 203.233 76.8609 208.058 76.8609C210.804 76.8609 213.068 76.4248 214.85 75.5526C216.631 74.6078 218.004 73.5539 218.969 72.391C219.934 71.2281 220.602 70.2105 220.973 69.3383C221.419 68.4662 221.641 68.0301 221.641 68.0301H233.443C233.443 68.0301 233.258 68.6842 232.887 69.9925C232.515 71.2281 231.81 72.7907 230.771 74.6805C229.806 76.5702 228.396 78.4599 226.54 80.3496C224.685 82.2393 222.235 83.8383 219.192 85.1466C216.149 86.3822 212.437 87 208.058 87ZM192.248 51.8947H221.753C221.456 46.807 219.897 43.0639 217.077 40.6654C214.33 38.2669 211.101 37.0677 207.39 37.0677C203.233 37.0677 199.782 38.4123 197.036 41.1015C194.289 43.718 192.693 47.3158 192.248 51.8947Z",
  "M154.235 19.7331L144.103 19.6241L153.455 0H165.925L154.235 19.7331ZM149.67 87C144.771 87 140.503 86.1642 136.866 84.4925C133.229 82.7481 130.222 80.4586 127.847 77.6241C125.546 74.7168 123.802 71.4825 122.614 67.9211C121.501 64.3596 120.944 60.7256 120.944 57.0188C120.944 53.3847 121.501 49.787 122.614 46.2256C123.802 42.6642 125.546 39.4298 127.847 36.5226C130.148 33.6153 133.043 31.3258 136.532 29.6541C140.095 27.9098 144.325 27.0376 149.224 27.0376C154.346 27.0376 158.911 28.2005 162.919 30.5263C166.927 32.7794 170.045 36.1591 172.271 40.6654C174.572 45.099 175.723 50.6228 175.723 57.2368V60.6165H133.748C134.045 65.0501 135.567 68.8659 138.313 72.0639C141.059 75.2619 144.845 76.8609 149.67 76.8609C152.416 76.8609 154.68 76.4248 156.461 75.5526C158.243 74.6078 159.616 73.5539 160.581 72.391C161.62 71.2281 162.325 70.2105 162.696 69.3383C163.067 68.4662 163.253 68.0301 163.253 68.0301H175.055C175.055 68.0301 174.869 68.6842 174.498 69.9925C174.127 71.2281 173.459 72.7907 172.494 74.6805C171.529 76.5702 170.082 78.4599 168.152 80.3496C166.296 82.2393 163.847 83.8383 160.804 85.1466C157.834 86.3822 154.123 87 149.67 87ZM133.86 51.8947H163.364C163.142 46.807 161.62 43.0639 158.799 40.6654C155.979 38.2669 152.75 37.0677 149.113 37.0677C144.882 37.0677 141.393 38.4123 138.647 41.1015C135.901 43.718 134.305 47.3158 133.86 51.8947Z",
  "M89.311 85.9098V28.1278H102.004V35.7594H102.449C103.562 33.5063 105.307 31.5075 107.682 29.7631C110.131 27.9461 113.657 27.0376 118.259 27.0376C119.669 27.0376 120.857 27.1103 121.822 27.2556C122.861 27.401 123.381 27.4737 123.381 27.4737V39.4662C123.381 39.4662 122.824 39.3935 121.711 39.2481C120.597 39.1028 119.335 39.0301 117.925 39.0301C112.729 39.0301 108.758 40.4837 106.012 43.391C103.34 46.2256 102.004 50.8408 102.004 57.2368V85.9098H89.311Z",
  "M43.7442 0C67.9034 0 87.4883 19.4756 87.4883 43.5C87.4883 67.5244 67.9034 87 43.7442 87C19.5849 87 0 67.5244 0 43.5C0 19.4756 19.5849 0 43.7442 0ZM67.4745 14.854C56.6654 5.64906 36.7708 11.1125 23.0397 27.0565C9.30869 43.0009 6.94063 63.3887 17.7497 72.5938C28.5589 81.7989 48.4516 76.3357 62.1827 60.3913C75.9137 44.4469 78.2837 24.0591 67.4745 14.854Z",
];
// The eye, in the wordmark's 234 x 87: the white's middle, how far the pupil
// goes along it and across it, and the way it leans.
const EYE = { x: 42.7, y: 43.5, along: 25, across: 11, lean: -0.856 };
const HOME = { x: 66.53, y: 31.72 };

// left, top and width in % of the card; on a portrait card, the second set.
const STICKERS = [
  { id: "cafe", ratio: 1.555, wide: [9, 14, 14], tall: [6, 10, 34] },
  { id: "opening", ratio: 2.283, wide: [70, 12, 19], tall: [50, 17, 42] },
  { id: "bakery", ratio: 2.272, wide: [39, 9, 15], tall: [32, 29, 36] },
  { id: "star", ratio: 1.007, wide: [84, 62, 9], tall: [68, 62, 22] },
  { id: "oree", ratio: 1.567, wide: [11, 69, 15], tall: [8, 65, 34] },
  { id: "address", ratio: 4.354, wide: [45, 78, 30], tall: [17, 83, 66] },
];

export function OreePlay() {
  const stage = useRef<HTMLDivElement>(null);
  const word = useRef<SVGSVGElement>(null);
  const pupil = useRef<SVGCircleElement>(null);
  const { near, seen } = useNear(stage);

  useEffect(() => {
    const el = stage.current;
    const eye = word.current;
    if (!el || !eye || !pupil.current || !seen) return;
    if (!window.matchMedia(MOTION_OK).matches) return;
    const toX = gsap.quickTo(pupil.current, "x", { duration: 0.5 });
    const toY = gsap.quickTo(pupil.current, "y", { duration: 0.5 });
    const look = (dx: number, dy: number) => {
      const c = Math.cos(EYE.lean);
      const s = Math.sin(EYE.lean);
      const far = Math.max(1, Math.hypot(dx, dy));
      const u = ((dx * c + dy * s) / far) * EYE.along;
      const v = ((dy * c - dx * s) / far) * EYE.across;
      toX(EYE.x + u * c - v * s - HOME.x);
      toY(EYE.y + u * s + v * c - HOME.y);
    };
    let still = 0;
    const onMove = (e: PointerEvent) => {
      still = performance.now();
      const box = eye.getBoundingClientRect();
      const px = 234 / box.width;
      look(
        ((e.clientX - box.left) * px - EYE.x) / 40,
        ((e.clientY - box.top) * px - EYE.y) / 40,
      );
    };
    // Left alone, it looks about.
    const about = window.setInterval(() => {
      if (performance.now() - still < 2500) return;
      const a = Math.random() * Math.PI * 2;
      look(Math.cos(a), Math.sin(a));
    }, 1600);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerdown", onMove);
    return () => {
      window.clearInterval(about);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onMove);
    };
  }, [seen]);

  const drag = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const box = stage.current?.getBoundingClientRect();
    if (!box || e.button) return;
    const me = el.getBoundingClientRect();
    const x = Number(gsap.getProperty(el, "x")) - e.clientX;
    const y = Number(gsap.getProperty(el, "y")) - e.clientY;
    const held = { x: e.clientX, y: e.clientY };
    const clampX = gsap.utils.clamp(box.left - me.left, box.right - me.right);
    const clampY = gsap.utils.clamp(box.top - me.top, box.bottom - me.bottom);
    el.setPointerCapture(e.pointerId);
    // The one held comes to the front
    el.parentElement
      ?.querySelectorAll<HTMLElement>("[data-sticker]")
      .forEach((n) => (n.style.zIndex = n === el ? "2" : "1"));
    gsap.to(el, { scale: 1.08, duration: 0.25 });
    const move = (m: PointerEvent) =>
      gsap.set(el, {
        x: x + held.x + clampX(m.clientX - held.x),
        y: y + held.y + clampY(m.clientY - held.y),
      });
    const drop = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", drop);
      el.removeEventListener("pointercancel", drop);
      gsap.to(el, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.5)" });
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", drop);
    el.addEventListener("pointercancel", drop);
  };

  return (
    <div
      ref={stage}
      role="group"
      aria-label="Orée wordmark and stickers, interactive"
      className="@container-size absolute inset-0 overflow-clip bg-[#fdfbef]"
    >
      <svg
        ref={word}
        viewBox="0 0 234 87"
        role="img"
        aria-label="Orée"
        fill="#29271b"
        className="absolute top-1/2 left-1/2 w-[min(56cqw,140cqh)] -translate-1/2 @max-[600px]:w-[84cqw]"
      >
        {LETTERS.map((d) => (
          <path key={d.slice(0, 12)} d={d} fillRule="evenodd" />
        ))}
        <circle ref={pupil} cx={HOME.x} cy={HOME.y} r="8.18" />
      </svg>
      {near &&
        STICKERS.map((s) => (
          <div
            key={s.id}
            data-sticker
            onPointerDown={drag}
            className="absolute top-(--y) left-(--x) z-[1] w-(--w) cursor-grab touch-none select-none [--w:var(--ww)] [--x:var(--wx)] [--y:var(--wy)] active:cursor-grabbing @max-[600px]:[--w:var(--tw)] @max-[600px]:[--x:var(--tx)] @max-[600px]:[--y:var(--ty)]"
            style={
              {
                aspectRatio: s.ratio,
                "--wx": `${s.wide[0]}%`,
                "--wy": `${s.wide[1]}%`,
                "--ww": `${s.wide[2]}%`,
                "--tx": `${s.tall[0]}%`,
                "--ty": `${s.tall[1]}%`,
                "--tw": `${s.tall[2]}%`,
              } as React.CSSProperties
            }
          >
            <Image
              src={`/images/work/oree/play/${s.id}.svg`}
              alt=""
              fill
              unoptimized
              draggable={false}
              className="pointer-events-none"
            />
          </div>
        ))}
    </div>
  );
}
