"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Clock } from "@/components/widgets/clock";
import { MusicDisc } from "@/components/widgets/music-disc";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { useDesktop } from "@/lib/use-desktop";
import { useLeave } from "@/lib/leave";
import { isPlaying, onMusicChange, toggleMusic } from "@/lib/music";
import { email, isActive, navItems } from "@/lib/site";
import { useWorkAside, workOpen } from "@/lib/work-open";
import { usePage } from "@/lib/study-url";
import logo from "@/public/images/logo.svg";

// Phones and tablets (all but the desktop shell: lib/screen.ts). The page
// fills the screen under a top bar and is the only thing that scrolls (no
// page scroll round a scrolling panel):
//  - the top bar (60): the logo (back to Work) and two 44 buttons, email and
//    sound (the same switch as the disc);
//  - on phones and tablets held upright, the menu is behind a button of its
//    own beside the bar (Figma 110:5716): Work, About and Gallery come out in
//    a row under it (56 tall) and the page moves down to make the room;
//  - on small screens held sideways the menu sits in the bar instead, as
//    three 44-tall tabs, with "Available for freelance";
//  - the sidebar's clock and disc open About (AboutDials); its game stays on
//    desktop.
// Same cards as the desktop: neumorphic, squircle, the pixel face, the
// orange dot on the page you're on.

function useTabs() {
  const pathname = usePage();
  const leave = useLeave();
  return navItems.map(({ href, label }) => ({
    href,
    label,
    active: isActive(href, pathname),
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
const WAVE_AMP = 3.8;
const WAVE_SPEED = 5; // rad/s
const WAVE_BOX = 18; // CSS px
function drawWave(canvas: HTMLCanvasElement, amp: number, phase: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const px = Math.round(WAVE_BOX * Math.min(window.devicePixelRatio || 1, 3));
  if (canvas.width !== px) canvas.width = canvas.height = px;
  ctx.setTransform(px / WAVE_BOX, 0, 0, px / WAVE_BOX, 0, 0);
  ctx.clearRect(0, 0, WAVE_BOX, WAVE_BOX);
  ctx.strokeStyle = "#14161a";
  ctx.lineWidth = 1; // as the envelope's (Figma 97:3482)
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) {
    const k = i / 28;
    ctx.lineTo(
      1.125 + 15.75 * k,
      9 - amp * Math.sin(Math.PI * k) * Math.sin(k * 3 * Math.PI + phase),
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
    // (30 pictures a second are plenty for a line this small)
    let since = 0;
    const run = (_: number, ms: number) => {
      since += ms;
      if (since < 30) return;
      w.phase = (w.phase + (since / 1000) * WAVE_SPEED) % (Math.PI * 2);
      since = 0;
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
      className="group -ml-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-white transition-colors active:bg-accent"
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

/** The menu button's three lines (18 wide, 6 apart), which cross into an X
 *  (17.25 square) while it's open: the outer two swing over, the middle one
 *  shrinks away. */
function MenuIcon({ open }: { open: boolean }) {
  const line =
    "origin-center [transform-box:view-box] transition-[transform,opacity] duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)]";
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      overflow="visible"
      aria-hidden
    >
      <path
        d="M0 9h18"
        vectorEffect="non-scaling-stroke"
        className={line}
        style={{
          transform: open ? "rotate(45deg) scaleX(1.355)" : "translateY(-6px)",
        }}
      />
      <path
        d="M0 9h18"
        className={line}
        style={{
          transform: open ? "scaleX(0)" : "none",
          opacity: open ? 0 : 1,
        }}
      />
      <path
        d="M0 9h18"
        vectorEffect="non-scaling-stroke"
        className={line}
        style={{
          transform: open ? "rotate(-45deg) scaleX(1.355)" : "translateY(6px)",
        }}
      />
    </svg>
  );
}

/** The top of the phone and tablet shell: the bar, the menu button and the
 *  menu's row. Open, the row takes 62 (56 and its gap) and the page's frame
 *  is that much shorter, but what's in it keeps its size and is only cut at
 *  the foot (--panel-h, globals.css): nothing is measured or drawn again on
 *  the way. Choosing a page, a tap or a drag on the page, or Escape closes
 *  it. */
export function MobileTop() {
  const [open, setOpen] = useState(false);
  const tabs = useTabs();
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    // What's pinned to the page's foot rises with it ([data-raise]).
    const root = document.documentElement;
    root.dataset.menu = "";
    const close = () => setOpen(false);
    const outside = (e: Event) => {
      if ((e.target as Element).closest?.("[data-top]")) return;
      close();
      // Such a tap only closes it: the card under the finger isn't pressed.
      if (!(e instanceof MouseEvent && e.type === "click" && e.detail)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation(); // (a case study under it stays open)
      close();
      button.current?.focus();
    };
    // Turned sideways, the menu is in the bar.
    const upright = window.matchMedia(
      "(width < 40rem), (width < 80rem) and (orientation: portrait)",
    );
    window.addEventListener("click", outside, true);
    document.addEventListener("touchmove", outside, { passive: true });
    document.addEventListener("wheel", outside, { passive: true });
    window.addEventListener("keydown", onKey, true);
    upright.addEventListener("change", close);
    return () => {
      delete root.dataset.menu;
      window.removeEventListener("click", outside, true);
      document.removeEventListener("touchmove", outside);
      document.removeEventListener("wheel", outside);
      window.removeEventListener("keydown", onKey, true);
      upright.removeEventListener("change", close);
    };
  }, [open]);

  return (
    <>
      <div data-top className="flex shrink-0 gap-2 lg:hidden">
        <Back onBack={() => setOpen(false)} />
        <TopBar />
        <button
          ref={button}
          type="button"
          data-card
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="menu"
          aria-label={open ? "Close menu" : "Open menu"}
          className="neu hidden size-15 shrink-0 cursor-pointer place-items-center text-black outline-none focus-visible:text-accent data-press:shadow-neu-pressed foot:grid"
        >
          <MenuIcon open={open} />
        </button>
      </div>
      {/* (-mb: closed, it leaves no second gap) */}
      <div
        data-top
        data-open={open || undefined}
        className="group -mb-1.5 hidden h-0 shrink-0 transition-[height] duration-(--menu-time) ease-(--menu-ease) data-open:h-[62px] foot:block"
      >
        <nav
          id="menu"
          aria-label="Main"
          inert={!open}
          className="invisible grid grid-cols-3 gap-2 transition-[visibility] duration-(--menu-time) group-data-open:visible"
        >
          {tabs.map((t, i) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={t.active ? "page" : undefined}
              onClick={(e) => {
                setOpen(false);
                t.onClick(e);
              }}
              style={{ "--i": i } as React.CSSProperties}
              className="neu flex h-14 -translate-y-4 items-center justify-center font-pixel text-pixel font-medium tracking-[0.02em] text-black uppercase opacity-0 transition-[translate,opacity] duration-200 ease-out outline-none group-data-open:translate-y-0 group-data-open:opacity-100 group-data-open:delay-[calc(60ms+var(--i)*45ms)] group-data-open:duration-[400ms] focus-visible:text-accent data-press:shadow-neu-pressed"
            >
              <span className="relative">
                {t.active && <Dot />}
                {t.label}
              </span>
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}

/** While a case study is open: a card of its own before the bar (Figma
 *  117:7285), which gives way as it slides in from the side. */
function Back({ onBack }: { onBack: () => void }) {
  const on = useWorkAside();
  return (
    <div
      data-on={on || undefined}
      className="group -mr-2 w-0 shrink-0 transition-[width,margin] duration-(--menu-time) ease-(--menu-ease) data-on:mr-0 data-on:w-15 motion-reduce:transition-none"
    >
      {/* (the slide is on a box of its own: the intro animates the card, and
          GSAP would take its translate over) */}
      <div className="invisible w-15 -translate-x-19 transition-[translate,visibility] duration-(--menu-time) ease-(--menu-ease) group-data-on:visible group-data-on:translate-x-0 motion-reduce:transition-none">
        <button
          type="button"
          data-card
          inert={!on}
          onClick={() => {
            onBack();
            workOpen.close();
          }}
          aria-label="Back to work"
          className="neu grid size-15 cursor-pointer place-items-center text-black outline-none focus-visible:text-accent data-press:shadow-neu-pressed"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M1.8 9H17M5.86 3.93 1.5 8.28c-.33.34-.5.51-.5.72s.17.38.5.72l4.36 4.35" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function TopBar() {
  const tabs = useTabs();
  const pathname = usePage();
  const leave = useLeave();
  return (
    <header
      data-card
      className="neu flex h-15 min-w-0 flex-1 items-center gap-3 pr-2 pl-4"
    >
      <Link
        href="/"
        aria-label="Hiếu — work"
        onClick={(e) => (pathname === "/" ? workOpen.close() : leave(e, "/"))}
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

      {/* Available (upright there's only the logo and the buttons) */}
      <p className="m-0 flex flex-none items-center gap-2 font-ui text-[13px] leading-none whitespace-nowrap text-black foot:hidden">
        <span aria-hidden className="relative flex size-1.5 shrink-0">
          <span className="absolute inset-0 rounded-full bg-accent motion-safe:animate-ping" />
          <span className="relative size-1.5 rounded-full bg-accent" />
        </span>
        Available for freelance
      </p>

      <a
        href={`mailto:${email}`}
        aria-label={`Email ${email}`}
        className="ml-2 foot:ml-auto grid size-11 shrink-0 place-items-center rounded-full bg-white text-black transition-colors active:bg-accent active:text-white"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="none"
          stroke="currentColor"
          aria-hidden
        >
          <rect x="2.25" y="4.125" width="13.5" height="9.75" rx="1.875" />
          <path d="m3 5 6 5 6-5" strokeLinejoin="round" />
        </svg>
      </a>
      <SoundButton />
    </header>
  );
}

/** Phones and tablets: the sidebar's clock and disc, a card of its own
 *  on top of About, over its words. The card keeps its room from the first paint; the dials
 *  are mounted only there. */
export function AboutDials() {
  const desktop = useDesktop();
  return (
    <section aria-label="Clock and music" className="neu lg:hidden">
      <div className="mx-auto grid aspect-[414/216] w-full max-w-[467px] grid-cols-2 items-center gap-4 p-4">
        {!desktop && (
          <>
            <Clock className="relative aspect-square w-full" />
            <MusicDisc className="relative aspect-square w-full" />
          </>
        )}
      </div>
    </section>
  );
}
