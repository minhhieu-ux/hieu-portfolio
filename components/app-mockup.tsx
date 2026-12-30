"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { gsap, MOTION_OK } from "@/lib/gsap";
import type { App } from "@/lib/apps";
import { useNear } from "@/components/use-near";

// An app to tap through, as a card of a case study: its screens on phones in
// a row, the one in use in the middle.
// - It plays through the flow by itself until the visitor takes over: the
//   buttons on the screen work, and so do the phones either side, the step
//   names and arrows below, and a swipe.
// - Nothing in it scrolls, so the case study scrolls on over it; a screen
//   taller than the phone pans down to its foot by itself.
// Sizes are in cq units: the card scales as one piece.

const PHONE = 832; // the phone's height in the design's px, unless the app says
const STAY = 3200; // ms on a screen
const PAN = 2.6; // s for a tall screen to pan down

export function AppMockup({ app }: { app: App }) {
  const stage = useRef<HTMLDivElement>(null);
  const steps = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const swipe = useRef<number | null>(null);
  const { near, seen } = useNear(stage);
  const [at, setAt] = useState(0);
  const [taken, setTaken] = useState(false); // the visitor has taken over
  const last = app.screens.length - 1;
  const phone = app.phone ?? PHONE;
  // As wide as makes a screen fill it: its height less the frame round it.
  const wide = (0.98 * 375) / phone + 0.02;

  const go = (i: number) => {
    setTaken(true);
    setAt(Math.max(0, Math.min(last, i)));
  };

  // Out of view: it plays by itself again next time.
  if (!seen && taken) setTaken(false);

  // A tall screen pans to its foot, then the flow goes on.
  useEffect(() => {
    const el = layers.current[at];
    if (!seen || !el) return;
    const moves = window.matchMedia(MOTION_OK).matches;
    const over = app.screens[at].h - phone;
    const pan =
      over > 20
        ? gsap.to(el, {
            yPercent: (-100 * over) / app.screens[at].h,
            duration: moves ? PAN : 0,
            delay: moves ? 1.4 : 0,
            ease: "power2.inOut",
          })
        : null;
    const on =
      moves && (!taken || app.screens[at].waits)
        ? window.setTimeout(
            () => setAt(at === last ? 0 : at + 1),
            STAY + (pan ? PAN * 1000 : 0),
          )
        : 0;
    return () => {
      window.clearTimeout(on);
      pan?.kill();
      if (pan) gsap.to(el, { yPercent: 0, duration: 0.5 });
    };
  }, [app, at, last, phone, seen, taken]);

  // The step in use stays in sight in its row (which scrolls on phones).
  useEffect(() => {
    const row = steps.current;
    const step = row?.children[at] as HTMLElement | undefined;
    if (!row || !step) return;
    row.scrollTo({
      left: step.offsetLeft - (row.clientWidth - step.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [at]);

  const pill =
    "cursor-pointer rounded-full whitespace-nowrap transition-colors duration-200 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white";

  return (
    <div
      ref={stage}
      role="group"
      aria-label={`${app.name} app, interactive`}
      className="@container-size absolute inset-0 touch-pan-y bg-cover bg-center"
      style={{ backgroundImage: near ? `url(${app.backdrop})` : undefined }}
      onTouchStart={(e) => {
        // The row of steps scrolls sideways itself
        swipe.current = steps.current?.contains(e.target as Node)
          ? null
          : e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (swipe.current === null) return;
        const by = e.changedTouches[0].clientX - swipe.current;
        swipe.current = null;
        if (Math.abs(by) > 48) go(at + (by < 0 ? 1 : -1));
      }}
    >
      <div className="absolute inset-0 flex flex-col font-ui">
        <div className="relative min-h-0 flex-1 overflow-x-clip [--h:min(80cqh,150cqw)]">
          {near &&
            app.screens.map((s, i) => {
              const off = i - at;
              // Two either side are enough to fill the card and slide in from
              if (Math.abs(off) > 3) return null;
              return (
                <div
                  key={s.id}
                  aria-hidden={off !== 0}
                  className="absolute top-[calc(50%+1.5cqh)] left-1/2 h-(--h) overflow-clip rounded-[calc(var(--h)*0.06)] border-[calc(var(--h)*0.01)] border-black bg-white shadow-[0_3cqmin_7cqmin_rgba(0,0,0,0.22)] transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                  style={{
                    width: `calc(var(--h) * ${wide.toFixed(4)})`,
                    transform: `translate(calc(-50% + ${off} * var(--h) * 0.5), -50%) scale(${off ? 0.86 : 1})`,
                    opacity: Math.abs(off) > 2 ? 0 : 1,
                  }}
                >
                  <div
                    ref={(el) => {
                      layers.current[i] = el;
                    }}
                    className="relative w-full"
                    style={{ aspectRatio: `375 / ${s.h}` }}
                  >
                    <Image
                      src={`${app.base}/${s.id}.webp`}
                      alt=""
                      fill
                      unoptimized
                      loading="eager"
                      decoding="async"
                      draggable={false}
                    />
                    {off === 0 &&
                      s.spots.map(([to, label, x, y, w, h], k) => (
                        <button
                          key={k}
                          type="button"
                          aria-label={label}
                          onClick={() =>
                            go(app.screens.findIndex((n) => n.id === to))
                          }
                          className="group/spot absolute grid cursor-pointer place-items-center rounded-[calc(var(--h)*0.014)] outline-none focus-visible:outline-2 focus-visible:outline-accent"
                          style={{
                            left: `${(x / 375) * 100}%`,
                            top: `${(y / s.h) * 100}%`,
                            width: `${(w / 375) * 100}%`,
                            height: `${(h / s.h) * 100}%`,
                          }}
                        >
                          {k === 0 && label !== "Back" && (
                            <span
                              aria-hidden
                              className="size-[calc(var(--h)*0.04)] animate-ping rounded-full bg-black/25 [animation-duration:1.8s] motion-reduce:hidden"
                            />
                          )}
                        </button>
                      ))}
                  </div>
                  <span
                    aria-hidden
                    className="absolute top-[1.4%] left-[35%] h-[3.4%] w-[30%] rounded-full bg-black"
                  />
                  {off !== 0 && (
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={s.label}
                      onClick={() => go(i)}
                      className="absolute inset-0 cursor-pointer"
                    />
                  )}
                </div>
              );
            })}
        </div>
        {/* The steps, and back / on */}
        <div className="flex w-full shrink-0 items-center justify-between gap-4 p-[max(12px,calc(var(--u)*16))] text-[max(12px,calc(var(--u)*14))] leading-[1.2] font-medium tracking-[-0.01em] text-white">
          <div
            ref={steps}
            className="relative flex min-w-0 touch-pan-x overflow-x-auto [scrollbar-width:none]"
          >
            {app.screens.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-current={i === at ? "step" : undefined}
                onClick={() => go(i)}
                className={`${pill} px-[max(12px,calc(var(--u)*14))] py-[max(9px,calc(var(--u)*9))] ${i === at ? "bg-white text-black" : "hover:bg-white/15"}`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="flex shrink-0 rounded-full bg-black/15 p-[max(2px,calc(var(--u)*3))]">
            {[-1, 1].map((by) => (
              <button
                key={by}
                type="button"
                aria-label={by < 0 ? "Previous screen" : "Next screen"}
                disabled={by < 0 ? at === 0 : at === last}
                onClick={() => go(at + by)}
                className={`${pill} grid h-[max(32px,calc(var(--u)*30))] w-[max(38px,calc(var(--u)*40))] place-items-center hover:bg-white hover:text-black disabled:pointer-events-none disabled:opacity-40`}
              >
                <svg
                  viewBox="0 0 16 16"
                  aria-hidden
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-[max(16px,calc(var(--u)*16))]"
                >
                  <path
                    d={
                      by < 0 ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"
                    }
                  />
                </svg>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
