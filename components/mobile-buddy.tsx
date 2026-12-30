"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { HomeBuddy } from "@/components/illustrations/home-buddy";
import { Toy } from "@/components/toy";
import { buddy } from "@/lib/buddy";
import { gsap, MOTION_OK } from "@/lib/gsap";
import type { SceneName } from "@/lib/toy/messages";
import { useDesktop } from "@/lib/use-desktop";

// Hiếu on phones and tablets (lib/buddy.ts), where there's no sidebar for him.
// Opening the site on Work: on an empty screen, no header, he walks in to its
// middle, pulls up his stool and gets to work, a small count to 100% at the
// foot. Then the cards come up from there, and as the first one reaches his
// desk it throws him out at the top; the header comes in after him
// (components/bento-intro.tsx). A tap skips the walk. The count is in the page
// as it's sent, so something is there before any script runs.
// Between pages: he's there, under the header, going from the one page's scene
// to the next one's, until that page comes up under him (lib/leave.ts).
// The rest of the time he's out of sight and not drawn.

const SCENES: Record<string, SceneName> = {
  "/about": "about",
  "/gallery": "gallery",
};
const sceneOf = (page: string) => SCENES[page] ?? "work";

const PATIENCE = 5; // s for him to be drawn: after that, without him
const LONGEST = 5; // s more for the pictures, once he sits
const LATER = 2500; // ms: opened elsewhere, he's made once the page is there
const FEET = 0.825; // of his picture's height: where the desk's legs end

const nothing = () => () => {};

export function MobileBuddy() {
  const page = usePathname();
  const phase = useSyncExternalStore(
    buddy.subscribe,
    buddy.phase,
    () => "wait" as const,
  );
  // (not until it's known what screen this is)
  const live = useSyncExternalStore(
    nothing,
    () => window.matchMedia(MOTION_OK).matches,
    () => false,
  );
  const desktop = useDesktop(false);
  const home = page === "/";
  const intro = home && phase !== "off";

  useEffect(() => {
    if (!home || desktop) buddy.drop();
  }, [home, desktop]);

  if (desktop || (!live && !intro)) return null;
  return <Stage live={live} intro={intro} page={page} />;
}

function Stage({
  live,
  intro,
  page,
}: {
  live: boolean;
  intro: boolean;
  page: string;
}) {
  const him = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLParagraphElement>(null);
  const [made, setMade] = useState(false);
  const [gone, setGone] = useState(false); // no 3D here, or too late
  const [to, setTo] = useState<string | null>(null); // on our way there
  const way = useRef({ walk: 0, sat: false, skip: false });
  // Pushed while the edge under him gains speed; as it slows down he flies on.
  const flight = useRef({ y: 0, speed: 0, feet: 0 });
  const stand = () => {
    if (!him.current) return;
    gsap.killTweensOf(him.current);
    gsap.set(him.current, { y: 0 });
    const r = him.current.getBoundingClientRect();
    flight.current = { y: 0, speed: 0, feet: r.top + r.height * FEET };
  };
  const carry = (top: number) => {
    const f = flight.current;
    const dt = gsap.ticker.deltaRatio();
    const y = Math.min(0, f.y + f.speed * dt, top - f.feet);
    f.speed = (y - f.y) / dt;
    f.y = y;
    gsap.set(him.current, { y });
  };

  // ── opening the site ──
  const opening = live && intro;
  useEffect(() => {
    if (!opening) return;
    let shown = 0;
    let t = 0;
    let set = 0; // when he set out, and the count then
    let from = 0;
    let seated = 0;
    let pictures = false;
    let asked = false;
    let end: gsap.core.Tween | undefined;

    const lift = () => {
      gsap.to(count.current, { autoAlpha: 0, duration: 0.2, ease: "none" });
      stand();
      buddy.lift(carry);
    };
    const tick = (_: number, ms: number) => {
      t += Math.min(ms, 100) / 1000;
      const { walk, sat, skip } = way.current;
      // The covers in view, once the list is there
      if (!asked && buddy.ready()) {
        asked = true;
        const foot = window.innerHeight;
        const covers = [
          ...document.querySelectorAll<HTMLImageElement>("[data-card-in] img"),
        ].filter((i) => i.getBoundingClientRect().top < foot);
        void Promise.all(
          covers.map((i) => {
            i.loading = "eager";
            return i.decode().catch(() => {});
          }),
        ).then(() => (pictures = true));
      }
      const alone = !walk && (sat || t > PATIENCE);
      if (alone && !sat) setGone(true);
      if (!set && (walk || alone || skip)) {
        set = t;
        from = shown;
      }
      if (!seated && (sat || alone || skip)) seated = t;
      const long = skip || alone ? 0.5 : walk;
      const goal = set
        ? from + (100 - from) * Math.min(1, (t - set) / long)
        : 12 * (1 - Math.exp(-t / 1.5));
      const all = seated && buddy.ready();
      const done = all && (pictures || t - seated > LONGEST);
      shown = Math.max(shown, Math.min(goal, done ? 100 : 99));
      if (count.current)
        count.current.textContent = `${String(Math.floor(shown)).padStart(2, "0")}%`;
      if (shown < 100) return;
      gsap.ticker.remove(tick);
      end = gsap.delayedCall(skip ? 0 : 0.15, lift);
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      end?.kill();
    };
  }, [opening]);

  // ── between pages ──
  useEffect(() => {
    if (!live || intro) return;
    const later = window.setTimeout(() => setMade(true), LATER);
    return () => window.clearTimeout(later);
  }, [live, intro]);
  const guide = {
    come(href: string) {
      setTo(href);
      stand();
      gsap.fromTo(
        him.current,
        { autoAlpha: 0, scale: 0.94 },
        { autoAlpha: 1, scale: 1, duration: 0.35, delay: 0.1 },
      );
    },
    carry,
    go: () => setTo(null),
  };
  useEffect(() => () => buddy.serve(null), []);

  return (
    <div
      aria-hidden
      onPointerDown={() => (way.current.skip = true)}
      data-between={!intro || undefined}
      // Between pages: only the panel's room, under the header
      className={`fixed inset-0 z-10 hidden overflow-clip motion-safe:[.js_&]:max-lg:block data-between:pointer-events-none data-between:top-[74px] ${intro || to ? "" : "invisible"}`}
    >
      <div
        ref={him}
        className="absolute inset-x-0 top-[calc(50%-min(50%,220px))] h-[min(100%,440px)] sm:top-[calc(50%-min(50%,270px))] sm:h-[min(100%,540px)]"
      >
        {live && !gone && (intro || made) && (
          <Toy
            scene={sceneOf(to ?? page)}
            walk={intro}
            idle={!intro && !to}
            onWay={(m) => {
              if (typeof m === "object") way.current.walk = m.walk;
              else if (m === "ready") {
                setMade(true);
                buddy.serve(guide);
              } else {
                way.current.sat = true; // (or nobody to wait for)
                if (m === "fail") buddy.serve(null);
              }
            }}
            className="absolute inset-0"
            fallback={
              intro && (
                <HomeBuddy className="absolute top-1/2 left-1/2 aspect-[34/20] w-55 -translate-1/2" />
              )
            }
          />
        )}
      </div>
      {intro && (
        <p
          ref={count}
          className="absolute inset-x-0 bottom-[calc(16px+var(--foot))] m-0 text-center font-ui text-[12px] leading-none font-medium text-black tabular-nums"
        >
          00%
        </p>
      )}
    </div>
  );
}
