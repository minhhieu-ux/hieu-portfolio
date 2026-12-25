"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { HomeGame } from "@/components/games/home-game";
import { Clock } from "@/components/widgets/clock";
import { MusicDisc } from "@/components/widgets/music-disc";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { useDesktop } from "@/lib/use-desktop";
import { useLeave } from "@/lib/leave";
import { isPlaying, onMusicChange, toggleMusic } from "@/lib/music";
import { email, navItems } from "@/lib/site";
import { useWorkAside, useWorkOpen, workOpen } from "@/lib/work-open";
import logo from "@/public/images/logo.svg";

// Phones and tablets (all but the desktop shell: lib/screen.ts), from the design review: what
// matters comes first and what's touched gets the room. The page fills the
// screen between two bars and is the only thing that scrolls (no page
// scroll round a scrolling panel):
//  - the top bar (56): the logo (back to Work), "Available for freelance", and two 44 buttons,
//    email and sound (the same switch as the disc); on small screens held
//    sideways the menu sits in it too, as three 44-tall tabs;
//  - on phones and tablets held upright, the menu is a tab bar at the foot instead (56 tall, a third
//    of the width each, clear of the home indicator), in the thumb's reach;
//  - the sidebar's clock and disc open About (AboutDials), and its game
//    ends it (AboutGame, a card of its own).
// Same cards as the desktop: neumorphic, squircle, the pixel face, the
// orange dot on the page you're on.

function useTabs() {
  const pathname = usePathname();
  const leave = useLeave();
  return navItems.map(({ href, label }) => ({
    href,
    label,
    active: pathname === href || pathname.startsWith(`${href}/`),
    onClick: (e: React.MouseEvent<HTMLAnchorElement>) =>
      pathname === href ? workOpen.close() : leave(e, href),
  }));
}

function Dot() {
  return (
    <span
      aria-hidden
      className="absolute top-1/2 right-full mr-1.5 size-1.5 -translate-y-1/2 rounded-full bg-accent"
    />
  );
}

// The sound button's line, in a 16 box: a sine a wave and a half long,
// pinned flat at both ends, running to the left; `amp` 0 is a flat line.
// On a small canvas: an SVG path rewritten every frame made the browser lay
// the page out again each time, on every page, for as long as music played.
const WAVE_AMP = 3.4;
const WAVE_SPEED = 5; // rad/s
const WAVE_BOX = 18; // CSS px
function drawWave(canvas: HTMLCanvasElement, amp: number, phase: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const px = Math.round(WAVE_BOX * Math.min(window.devicePixelRatio || 1, 3));
  if (canvas.width !== px) canvas.width = canvas.height = px;
  ctx.setTransform(px / 16, 0, 0, px / 16, 0, 0);
  ctx.clearRect(0, 0, 16, 16);
  ctx.strokeStyle = "#14161a";
  ctx.lineWidth = 1.4;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) {
    const k = i / 28;
    ctx.lineTo(
      1 + 14 * k,
      8 - amp * Math.sin(Math.PI * k) * Math.sin(k * 3 * Math.PI + phase),
    );
  }
  ctx.stroke();
}

/** The site's sound, on and off: one switch with the disc at the top of
 *  About. A line that swells into a running wave while it's on and settles
 *  flat when it's off (still, with reduced motion). */
function SoundButton() {
  const on = useSyncExternalStore(onMusicChange, isPlaying, () => false);
  const line = useRef<HTMLCanvasElement>(null);
  const wave = useRef({ amp: 0, phase: 0 });

  useEffect(() => {
    const w = wave.current;
    const draw = () => {
      if (line.current) drawWave(line.current, w.amp, w.phase);
    };
    if (!window.matchMedia(MOTION_OK).matches) {
      w.amp = on ? WAVE_AMP : 0;
      draw();
      return;
    }
    if (!on && w.amp === 0) return draw(); // flat already
    const run = (_: number, ms: number) => {
      w.phase = (w.phase + (ms / 1000) * WAVE_SPEED) % (Math.PI * 2);
      draw();
    };
    gsap.ticker.add(run);
    const swell = gsap.to(w, {
      amp: on ? WAVE_AMP : 0,
      duration: on ? 0.6 : 0.5,
      ease: "power2.out",
      onComplete: () => {
        if (on) return;
        gsap.ticker.remove(run);
        draw();
      },
    });
    return () => {
      swell.kill();
      gsap.ticker.remove(run);
    };
  }, [on]);

  return (
    <button
      type="button"
      onClick={toggleMusic}
      aria-pressed={on}
      aria-label="Sound and music"
      className="group -ml-1.5 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-white transition-colors active:bg-accent"
    >
      {/* (white while pressed) */}
      <canvas
        ref={line}
        aria-hidden
        className="size-4.5 group-active:brightness-0 group-active:invert"
      />
    </button>
  );
}

export function MobileTopBar() {
  const tabs = useTabs();
  const pathname = usePathname();
  const leave = useLeave();
  return (
    <header
      data-card
      className="neu flex h-14 shrink-0 items-center gap-3 pr-1.5 pl-4 lg:hidden"
    >
      <Link
        href="/work"
        aria-label="Hiếu — work"
        onClick={(e) =>
          pathname === "/work" ? workOpen.close() : leave(e, "/work")
        }
        className="-ml-2 flex h-11 shrink-0 items-center px-2"
      >
        <Image
          src={logo}
          alt=""
          width={61}
          height={24}
          className="h-5 w-auto"
        />
      </Link>

      {/* Held sideways: the menu, in the bar */}
      <nav
        aria-label="Main"
        className="flex flex-1 justify-center gap-1 foot:hidden"
      >
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={t.active ? "page" : undefined}
            onClick={t.onClick}
            className="flex h-11 items-center rounded-full px-4 font-pixel text-pixel font-medium tracking-[0.02em] text-black uppercase transition-colors active:bg-black/5"
          >
            <span className="relative">
              {t.active && <Dot />}
              {t.label}
            </span>
          </Link>
        ))}
      </nav>

      {/* Available */}
      <p className="m-0 flex min-w-0 flex-none items-center justify-end gap-2 font-ui text-[13px] leading-none whitespace-nowrap text-black foot:flex-1">
        <span aria-hidden className="relative flex size-1.5 shrink-0">
          <span className="absolute inset-0 rounded-full bg-accent motion-safe:animate-ping" />
          <span className="relative size-1.5 rounded-full bg-accent" />
        </span>
        <span>
          Available
          {/* No room beside the logo on the smallest phones */}
          <span className="max-[359px]:hidden"> for freelance</span>
        </span>
      </p>

      <a
        href={`mailto:${email}`}
        aria-label={`Email ${email}`}
        className="ml-1 grid size-11 shrink-0 place-items-center rounded-full bg-white text-black transition-colors active:bg-accent active:text-white"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
          <rect
            x="3"
            y="5.5"
            width="18"
            height="13"
            rx="2.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path
            d="m4 7.5 8 6 8-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </a>
      <SoundButton />
    </header>
  );
}

/** Phones and upright tablets: the menu as a tab bar at the foot, in the thumb's reach. The page
 *  you're on has the dot; pressed-in is only while a finger is on it. It
 *  folds away below the screen while a case study is open, which takes its
 *  room. */
export function MobileTabs() {
  const tabs = useTabs();
  // Once the cover has filled the panel (nothing else is moving), until it
  // starts back.
  const study = useWorkOpen() !== null;
  const folded = useWorkAside() && study;
  return (
    <nav
      inert={folded}
      data-folded={folded || undefined}
      aria-label="Main"
      className="hidden shrink-0 grid-cols-3 gap-2 pb-[env(safe-area-inset-bottom)] transition-[margin] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] data-folded:-mb-[calc(4rem+env(safe-area-inset-bottom))] motion-reduce:transition-none foot:grid"
    >
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          data-card
          aria-current={t.active ? "page" : undefined}
          onClick={t.onClick}
          className="neu flex h-14 items-center justify-center font-pixel text-pixel font-medium tracking-[0.02em] text-black uppercase transition-shadow duration-150 data-press:shadow-neu-pressed"
        >
          <span className="relative">
            {t.active && <Dot />}
            {t.label}
          </span>
        </Link>
      ))}
    </nav>
  );
}

/** Phones and tablets: the sidebar's clock and disc, a card of its own
 *  on top of About, over its words. The card keeps its room from the first paint; the dials
 *  are mounted only there. */
export function AboutDials() {
  const desktop = useDesktop();
  return (
    <section aria-label="Clock and music" className="neu lg:hidden">
      <div className="relative mx-auto aspect-[467/256] w-full max-w-[467px]">
        {!desktop && (
          <>
            <Clock className="absolute top-[10.94%] left-[6%] aspect-square w-[42.83%]" />
            <MusicDisc className="absolute top-[10.94%] left-[53.96%] aspect-square w-[42.83%]" />
          </>
        )}
      </div>
    </section>
  );
}

/** Phones and tablets: the sidebar's game, a card of its own after About's
 *  words, as tall as the screen between the bars. Mounted only there. */
export function AboutGame() {
  const desktop = useDesktop();
  if (desktop) return null;
  return (
    <section
      aria-label="Game"
      className="neu relative mt-2 h-full snap-start overflow-clip lg:hidden"
    >
      <HomeGame />
    </section>
  );
}
