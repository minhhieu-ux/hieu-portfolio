"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef } from "react";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { coverFit, coverRatio, reel, sites, type Shown } from "@/lib/work";
import { driftBy, SPARE } from "@/lib/drift";
import { ahead, enter } from "@/lib/enter";
import { tieEnd } from "@/lib/tie";
import { workOpen } from "@/lib/work-open";
import { isDesktop } from "@/lib/screen";
import { rowsOf } from "@/lib/rows";
import { AppMockup } from "@/components/app-mockup";
import { CardVideo } from "@/components/card-video";
import { CornerCard, cornerCard, CornerIcon } from "@/components/corner-card";
import { EvaPlay } from "@/components/eva-play";
import { OreePlay } from "@/components/oree-play";
import { linked, RunLink } from "@/components/run-link";
import { TeslaFooter, TeslaIntro } from "@/components/tesla-live";
import { VietsonFooter } from "@/components/vietson-footer";
import { SiteMockup } from "@/components/site-mockup";

// A project's case study, over the Work reel once its cover has opened out
// across the panel. It starts on that same cover, on the same spot, so the hand-over
// is seamless; scroll down past the project's details through the
// pictures, each in its own card, to the next project at the end.
// - Each picture fades in (settling from a little larger) the first time
//   it's seen — once per picture per project, never again on the way back
//   up or on a later visit.
// - At the foot, the next project: a ring, its percentage in the middle,
//   fills as you keep scrolling past the end (as fast as you scroll); full,
//   the next project opens. Stop short and it stays where it got to
//   (scroll back up off the end and it empties); it never runs by itself. Clicking it goes straight on.
// Back (or Esc) closes it and the cover shrinks back into the strip.

// The study's cards: the site's one card corner (16, iOS squircle where the
// browser has it).
const CARD_CORNER = "rounded-card";
// "In progress", beside the year (it doesn't make its line any taller)
const BADGE =
  "ml-[0.6em] inline-block rounded-full px-[0.75em] py-[0.35em] -my-[0.35em] align-[0.06em] text-[0.82em] leading-none font-medium";
// Pieces of real websites: one shape on every screen
const PLAY_SHAPE: Record<string, string> = {
  vietson: "aspect-[16/10]",
  "tesla-intro": "aspect-[1920/1122]",
  "tesla-footer": "aspect-[1920/1091]",
};

// The panel's width, for the pictures' files.
// (Phones: a little under their whole width. The largest ones, 1290 px and up
// across, would else fetch and unpack the 1920 file, 2.5 times the 1200.)
export const PHONE_SIZE = "90vw";
export const STUDY_SIZES = `(min-width: 1024px) and (orientation: landscape) 75vw, (min-width: 640px) 100vw, ${PHONE_SIZE}`;

const HALF_SIZES = `(min-width: 1024px) and (orientation: landscape) 38vw, (min-width: 640px) 50vw, ${PHONE_SIZE}`;

// A picture's frame (width / height): its own proportions, or on desktop, with
// parallax, a little lower, the picture sliding through it: as wide as ever,
// none of it lost. Side by side: as wide as makes them equally tall (×100: a
// sum under 1 wouldn't fill the row).
const FRAME =
  "aspect-(--ratio) grow-[calc(var(--ratio)*100)] lg:aspect-(--ratio-lg) lg:grow-[calc(var(--ratio-lg)*100)]";
const frameOf = ({ img, parallax }: Shown) => {
  const ratio = img.width / img.height;
  return {
    "--ratio": ratio,
    "--ratio-lg": ratio * (parallax ? 1 + SPARE : 1),
  } as React.CSSProperties;
};

const FILL_PX = 2800; // px of wheel scrolling past the end to fill the ring (heavy: a deliberate push)
const FILL_TOUCH_PX = 770; // px of swiping past the end, on touch screens
const ARRIVE = 300; // ms at the end before the wheel starts filling the ring
const RING = 120; // Figma px across (60:2729)

// A person's name never breaks over two lines (one name to a line; a long one,
// or one that's a link, may).
const whole = (names: string) =>
  names
    .split("\n")
    .map(
      (n) =>
        n.length > 26 || Object.keys(sites).some((s) => n.includes(s))
          ? n
          : n.replace(/(?<!:) /g, "\u00a0"), // ("Lecturer: …" may, after it)
    )
    .join("\n");

// Pictures already seen, per project (by name: both slots of the strip
// count as one): they don't fade in again.
const seen = new Map<string, Set<number>>();
const MOTION_OK_NOW = () => window.matchMedia(MOTION_OK).matches;

export function WorkDetail({
  index,
  onClose,
  onNext,
}: {
  index: number;
  onClose: () => void;
  onNext: (i: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const shown = useRef(false); // a project has been shown here already
  const leaveRef = useRef(() => onNext(next));
  const p = reel[index]; // a slot of the strip
  const next = (index + 1) % reel.length;

  // Keys go to the study (its own scrolling, the foot's rush), not the
  // reel behind it.
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, [index]);

  // What it covers is out of reach of the Tab key and screen readers (in the
  // panel only the page: the clock and the "Available" tag stay).
  useLayoutEffect(() => {
    const el = ref.current;
    const host = el?.parentElement;
    const under = [...(host?.children ?? [])].filter(
      (o) =>
        o !== el &&
        !o.hasAttribute("inert") &&
        (!host?.matches("[data-site-panel]") || o.matches("section")),
    );
    under.forEach((o) => o.setAttribute("inert", ""));
    return () => under.forEach((o) => o.removeAttribute("inert"));
  }, []);

  // The pictures' parallax, where the browser can't do it alone.
  useEffect(() => driftBy(ref.current), [index]);
  useEffect(() => {
    const el = ref.current;
    if (!el || isDesktop()) return;
    return ahead(el, [...el.querySelectorAll<HTMLElement>("[data-pic]")]);
  }, [index]);

  useGSAP(
    () => {
      const scroller = ref.current;
      if (!scroller) return;
      // The study starts out see-through over its cover, which already fills
      // the panel underneath, and takes its place in one go once its own
      // copy of the picture (the same, on the same spot) is painted: nothing
      // to see. Only what's new on it then fades in. (A cross-fade of the
      // whole study made it blink on Android.) A trace of opacity, not
      // none: the browser gets it drawn beforehand. Never hidden, so it
      // keeps the focus and the wheel.
      let gone = false;
      if (MOTION_OK_NOW()) {
        gsap.set(scroller, { opacity: 0.01 });
        const fresh = gsap.utils.toArray<HTMLElement>("[data-fresh]");
        gsap.set(fresh, { opacity: 0 });
        const cover =
          scroller.querySelector<HTMLImageElement>("[data-study-cover]");
        const ready = cover?.decode().catch(() => {});
        // (The same picture is still up underneath: better to wait for a
        // slow one than to show the study without it.)
        const late = new Promise((r) => window.setTimeout(r, 5000));
        void Promise.race([ready, late]).then(() => {
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              if (gone) return;
              gsap.set(scroller, { opacity: 1 });
              gsap.to(fresh, {
                opacity: 1,
                duration: 0.5,
                ease: "power1.out",
                clearProps: "opacity",
              });
            }),
          );
        });
      } else gsap.set(scroller, { opacity: 1 });
      // The wheel that filled the last ring may still be running (a
      // trackpad's momentum): it mustn't scroll the new project down. Held
      // until the wheel goes quiet.
      let quietAt = 0;
      let hold = shown.current;
      const holdUntil = performance.now() + 1000;
      const onHold = (e: WheelEvent) => {
        if (!hold) return;
        const now = performance.now();
        if ((quietAt && now - quietAt > 150) || now > holdUntil) {
          hold = false;
          return;
        }
        quietAt = now;
        e.preventDefault();
      };
      scroller.addEventListener("wheel", onHold, { passive: false });
      shown.current = true;
      // A new project starts at its top, before any trigger is made: made
      // further down, they'd all fire at once (and its pictures would count
      // as seen without ever fading in).
      // (instant: also stops a smooth scroll still running from before)
      scroller.scrollTo({ top: 0, behavior: "instant" });
      const mm = gsap.matchMedia();
      const done = seen.get(p.name) ?? new Set<number>();
      seen.set(p.name, done);

      mm.add(MOTION_OK, () => {
        // Pictures: the first time each card comes into view, it fades up
        // into place (its picture settling from a slight zoom).
        const pics = gsap.utils
          .toArray<HTMLElement>("[data-pic]")
          .filter((el) => !done.has(Number(el.dataset.pic)));
        const flips = gsap.utils.toArray<HTMLElement>("[data-flip]");
        if (!isDesktop()) {
          // Phones and tablets: the same, run by the browser alone.
          const offs = [
            enter(scroller, pics, {
              from: { transform: "translate3d(0, 56px, 0)" },
              duration: 800,
              easing: "cubic-bezier(0.215, 0.61, 0.355, 1)",
              apart: 80,
              onEnter: (el) => done.add(Number(el.dataset.pic)),
            }),
            enter(scroller, flips, {
              from: {
                transform:
                  "perspective(500px) translateY(18px) rotateX(-75deg)",
                transformOrigin: "50% 100%",
              },
              duration: 800,
              easing: "cubic-bezier(0.16, 1, 0.3, 1)",
              apart: 40,
              with: scroller.querySelector("[data-info]"),
            }),
          ];
          return () => offs.forEach((off) => off());
        }
        const rise = () => 80 * (scroller.clientHeight / 1064); // ~80 at 1080
        if (pics.length) {
          // (a trace, not none: drawn, its picture decoded, before it fades in)
          gsap.set(pics, { opacity: 0.01, y: rise });
          gsap.set(
            pics.map((el) => el.firstElementChild),
            { scale: 1.08 },
          );
        }
        ScrollTrigger.batch(pics, {
          scroller,
          start: "top 92%", // once it's in view: the fade is seen
          once: true,
          onEnter: (batch) => {
            batch.forEach((el) =>
              done.add(Number((el as HTMLElement).dataset.pic)),
            );
            gsap.to(batch, {
              opacity: 1,
              y: 0,
              duration: 0.9,
              ease: "power3.out",
              stagger: 0.1,
              overwrite: true,
            });
            gsap.to(
              batch.map((el) => el.firstElementChild),
              {
                scale: 1,
                duration: 1.2,
                ease: "power3.out",
                stagger: 0.1,
                overwrite: true,
              },
            );
          },
        });
        // The details card: the first time it comes into view, its lines
        // flip up into place one after another. (See-through till then, not
        // hidden: the Tab key and screen readers find them.)
        if (flips.length) {
          gsap.set(flips, {
            opacity: 0,
            y: 18,
            rotationX: -75,
            transformOrigin: "50% 100%",
            transformPerspective: 500,
          });
          ScrollTrigger.create({
            trigger: "[data-info]",
            scroller,
            start: "top 92%",
            once: true,
            onEnter: () =>
              gsap.to(flips, {
                opacity: 1,
                y: 0,
                rotationX: 0,
                duration: 0.8,
                ease: "expo.out",
                stagger: 0.04,
                overwrite: true,
              }),
          });
        }
      });

      // The foot's content comes up as the last picture slides off it, and
      // fades back out as you scroll back up over it (tied to the scroll).
      const footBody = gsap.utils.toArray<HTMLElement>("[data-foot] > div > *");
      const foot = scroller.querySelector<HTMLElement>("[data-foot]");
      // The foot in view (half of it clear of the last picture): the
      // panel's frame shows round it.
      if (foot)
        ScrollTrigger.create({
          scroller,
          start: () =>
            ScrollTrigger.maxScroll(scroller) - foot.offsetHeight * 0.5,
          end: () => ScrollTrigger.maxScroll(scroller) + 1,
          invalidateOnRefresh: true,
          onToggle: (st) => workOpen.foot(st.isActive),
        });
      if (foot && footBody.length)
        gsap.fromTo(
          footBody,
          { opacity: 0 },
          {
            opacity: 1,
            // Stays faint while the last picture still covers it, and
            // lights up as it comes clear (scrubbed: scrolling back up
            // fades it again). The row sits mid-foot, so it starts once
            // the picture's edge is down to about the row.
            ease: "power1.in",
            scrollTrigger: {
              scroller,
              start: () =>
                ScrollTrigger.maxScroll(scroller) - foot.offsetHeight * 0.55,
              end: () => ScrollTrigger.maxScroll(scroller),
              scrub: true,
              invalidateOnRefresh: true,
            },
          },
        );

      // The foot: a ring that fills as you scroll on past the end (as fast
      // as you scroll), then the next project. It never runs by itself:
      // stop short and it holds (scrolling back up empties it).
      const arc = scroller.querySelector<SVGCircleElement>("[data-arc]");
      const pct = scroller.querySelector<HTMLElement>("[data-pct]");
      const ring = { v: 0 }; // shown
      let want = 0; // where scrolling has taken it
      let leaving = false;
      const draw = () => {
        if (arc) {
          arc.style.strokeDashoffset = String(100 - ring.v * 100);
          // At 0 the stroke's end still leaves a dot at 12 o'clock
          arc.style.opacity = ring.v > 0.002 ? "1" : "0";
        }
        if (pct) pct.textContent = `${Math.round(ring.v * 100)}%`;
      };
      const leave = () => {
        if (leaving) return;
        leaving = true;
        // The foot's content fades out first, then the next project.
        if (!MOTION_OK_NOW() || !footBody.length) return onNext(next);
        gsap.to(footBody, {
          opacity: 0,
          y: -12,
          duration: 0.35,
          ease: "power2.in",
          stagger: 0.04,
          overwrite: true,
          onComplete: () => onNext(next),
        });
      };
      leaveRef.current = leave; // the ring's click goes the same way, once
      const drain = () => {
        if (leaving) return;
        want = 0;
        gsap.to(ring, {
          v: 0,
          duration: 0.8,
          ease: "power2.inOut",
          overwrite: true,
          onUpdate: draw,
        });
      };
      let full = false;
      const pull = (by: number) => {
        if (leaving || full) return;
        want = gsap.utils.clamp(0, 1, want + by);
        full = want >= 1;
        if (full) {
          // Full: finish the stroke and go, whatever scrolling still comes.
          gsap.to(ring, {
            v: 1,
            duration: 0.2,
            ease: "power2.out",
            overwrite: true,
            onUpdate: draw,
            onComplete: leave,
          });
          return;
        }
        gsap.to(ring, {
          v: want,
          duration: 0.35,
          ease: "power2.out",
          overwrite: true,
          onUpdate: draw,
        });
      };
      const atEnd = () =>
        scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
      // Arriving at the end on a flick, its momentum doesn't count: only
      // scrolling once there.
      let endSince = 0;
      const onWheel = (e: WheelEvent) => {
        // Full, on our way: the rest of this flick goes nowhere.
        if (full || leaving) {
          e.preventDefault();
          return;
        }
        if (!atEnd()) {
          endSince = 0;
          return;
        }
        const px =
          e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 800 : 1);
        // Scrolling back up with the ring part-filled: it winds back first
        // (the % counts down), and the page only moves once it's empty.
        if (px < 0 && want > 0) {
          e.preventDefault();
          pull(px / FILL_PX);
          return;
        }
        if (!endSince) endSince = e.timeStamp;
        if (e.timeStamp - endSince < ARRIVE) return;
        if (px > 0) pull(px / FILL_PX);
      };
      let touchY = 0;
      // Only with the ring part-filled may a swipe be held back (it winds the
      // ring back before the page moves). Otherwise the listener is passive: a
      // blocking one makes every scroll wait for the page's scripts.
      let blocking = false;
      const listen = (block: boolean) => {
        if (block === blocking) return;
        blocking = block;
        scroller.removeEventListener("touchmove", onTouchMove);
        scroller.addEventListener("touchmove", onTouchMove, {
          passive: !block,
        });
      };
      const onTouchStart = (e: TouchEvent) => {
        touchY = e.touches[0]?.clientY ?? 0;
      };
      const onTouchEnd = () => listen(want > 0);
      const onTouchMove = (e: TouchEvent) => {
        const y = e.touches[0]?.clientY ?? 0;
        const by = touchY - y;
        touchY = y;
        if (!atEnd() || leaving || full) return;
        if (by < 0 && want > 0) {
          if (e.cancelable) e.preventDefault();
          pull(by / FILL_TOUCH_PX);
        } else if (by > 0) pull(by / FILL_TOUCH_PX);
      };
      const onKey = (e: KeyboardEvent) => {
        if (!atEnd()) return;
        if (want > 0 && ["ArrowUp", "PageUp"].includes(e.key)) {
          e.preventDefault();
          pull(e.key === "ArrowUp" ? -0.1 : -0.25);
          return;
        }
        if (e.key === "ArrowDown") pull(0.1);
        else if (["PageDown", " ", "End"].includes(e.key)) pull(0.25);
      };
      // Scrolled back up off the end: it empties.
      const onScroll = () => {
        if (want > 0 && !atEnd()) {
          drain();
          listen(false);
        }
      };
      scroller.addEventListener("wheel", onWheel, { passive: false });
      scroller.addEventListener("touchstart", onTouchStart, { passive: true });
      scroller.addEventListener("touchmove", onTouchMove, { passive: true });
      scroller.addEventListener("touchend", onTouchEnd, { passive: true });
      scroller.addEventListener("keydown", onKey);
      scroller.addEventListener("scroll", onScroll, { passive: true });
      draw();

      // Phones: the browser's own bars come and go, and the study with
      // them — measure again once they have.
      let again = 0;
      const ro = new ResizeObserver(() => {
        if (isDesktop()) return;
        window.clearTimeout(again);
        again = window.setTimeout(() => ScrollTrigger.refresh(true), 120);
      });
      ro.observe(scroller);

      return () => {
        gone = true;
        gsap.killTweensOf(scroller);
        ro.disconnect();
        window.clearTimeout(again);
        mm.revert();
        workOpen.foot(false); // closed, or on to the next project's top
        gsap.killTweensOf(ring);
        scroller.removeEventListener("wheel", onWheel);
        scroller.removeEventListener("touchstart", onTouchStart);
        scroller.removeEventListener("touchmove", onTouchMove);
        scroller.removeEventListener("touchend", onTouchEnd);
        scroller.removeEventListener("keydown", onKey);
        scroller.removeEventListener("scroll", onScroll);
        scroller.removeEventListener("wheel", onHold);
      };
    },
    { scope: ref, dependencies: [index], revertOnUpdate: true },
  );

  const details = (
    [
      ["Client", p.client],
      ["Year", p.year],
      ["Studio", p.studio],
      // One to a line
      ["Services", p.services.join("\n")],
    ] as const
  ).filter(([, v]) => v);

  const credits = p.credits ?? [];

  // Below lg the year heads the team's column, across from the client.
  const year = details.filter(([k]) => k === "Year");
  const columns = [
    details.map(([k, v]) => [k, v, k === "Year" ? "max-lg:hidden" : ""]),
    [
      ...year.map(([k, v]) => [k, v, "lg:hidden"]),
      ...credits.map(([k, v]) => [k, whole(v), ""]),
    ],
  ];

  return (
    // overscroll-none: no rubber-band at the top or the foot (macOS);
    // past the end, scrolling only fills the ring.
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={`${p.name} — case study`}
      tabIndex={-1}
      style={{ opacity: 0 }} // until its cover can paint (above)
      className="absolute inset-0 z-10 touch-pan-y overflow-x-hidden overflow-y-auto overscroll-none bg-background outline-none [scrollbar-width:none]"
    >
      {/* Back. Below lg it's in the top bar (components/mobile-chrome.tsx) */}
      <CornerCard side="left">
        <button
          type="button"
          data-fresh
          onClick={onClose}
          aria-label="Back to work"
          className={cornerCard}
        >
          <CornerIcon name="back" />
        </button>
      </CornerCard>

      {/* The cover, as it opened out: the whole panel, below lg across it in its own proportions, uncropped. Every picture is a card running to
          the panel's sides (no frame round them; the panel's own corners
          clip the outer ones), 4 (below lg 6) apart, on the panel's grey, above the
          foot, which waits underneath, pinned to the bottom */}
      <section className="relative z-[1] bg-background lg:h-full">
        <div
          className={`${CARD_CORNER} relative overflow-clip lg:h-full lg:aspect-auto!`}
          style={{ aspectRatio: coverRatio(p) }}
        >
          <Image
            data-study-cover
            src={p.cover.desktop}
            alt=""
            fill
            loading="eager"
            decoding="sync"
            sizes={STUDY_SIZES}
            style={coverFit(p)}
            className="drift-out" // (desktop) slower than the page as it scrolls away
          />
        </div>
      </section>

      {/* The details (Figma 60:2706): a white card, 16 in, two halves 32
          apart — the project's name (48, phones 32) with the intro at its foot; the facts
          and the team in two columns. The card is as tall as the facts, which
          then start level with the name; only when they're shorter than the
          intro does it set the height, 24 under the name, and they sit at
          the foot. Below lg they stack, the intro 24 under the name, the
          facts 32 under it */}
      <section className="relative z-[1] bg-background pt-1 max-lg:pt-1.5">
        <div
          data-info
          data-fresh // in view from the start below lg
          className={`${CARD_CORNER} flex flex-col gap-8 bg-white p-[max(12px,calc(var(--u)*16))] font-ui leading-[1.2] tracking-[-0.01em] max-lg:leading-[1.3] max-lg:tracking-normal lg:flex-row lg:gap-[calc(var(--u)*32)]`}
        >
          <div className="flex flex-1 flex-col justify-between gap-[max(24px,calc(var(--u)*24))]">
            <h2
              data-flip
              className="font-pixel text-[max(32px,calc(var(--u)*48))] leading-none font-bold tracking-[calc(var(--u)*-2)] text-balance uppercase text-black max-lg:text-[32px] sm:max-lg:text-[clamp(32px,5.5vw,48px)]"
            >
              {p.name}
            </h2>
            <p
              data-flip
              className="max-w-[calc(var(--u)*498)] text-[max(17px,calc(var(--u)*20))] sm:max-lg:text-[clamp(20px,2.8vw,28px)] font-medium text-pretty text-black max-lg:max-w-none lg:text-balance"
            >
              {linked(tieEnd(p.intro))}
            </p>
          </div>
          <div className="flex flex-1 gap-[max(16px,calc(var(--u)*32))] lg:self-end">
            {columns.map((col, c) => (
              <dl
                key={c}
                // Desktop: the team's column is 30% of this half, the facts
                // take the rest. Below lg: half the card's width each.
                className={`flex flex-col gap-[max(12px,calc(var(--u)*16))] min-w-0 flex-1 ${c ? "lg:w-[30%] lg:flex-none" : ""}`}
              >
                {col.map(([k, v, at], i) => (
                  <div
                    key={i}
                    className={`flex flex-col gap-[max(3px,calc(var(--u)*4))] ${at}`}
                  >
                    <dt
                      data-flip
                      className="text-[max(11px,calc(var(--u)*12))] sm:max-lg:text-[clamp(13px,1.6vw,16px)] font-medium text-black/40"
                    >
                      {k}
                    </dt>
                    <dd
                      data-flip
                      className="text-[max(13px,calc(var(--u)*14))] sm:max-lg:text-[clamp(15px,1.9vw,19px)] font-medium whitespace-pre-line text-black"
                    >
                      {linked(String(v), true)}
                      {k === "Year" && p.ongoing && (
                        <span className={`${BADGE} bg-accent/10 text-accent`}>
                          In progress
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
                {!c && p.demo && (
                  // The links side by side under the label
                  <div className="flex flex-wrap gap-x-[max(14px,calc(var(--u)*16))] gap-y-[max(3px,calc(var(--u)*4))]">
                    <dt
                      data-flip
                      className="w-full text-[max(11px,calc(var(--u)*12))] sm:max-lg:text-[clamp(13px,1.6vw,16px)] font-medium text-black/40"
                    >
                      Live demo
                    </dt>
                    {p.demo.map(([label, url]) => (
                      <dd
                        key={url}
                        data-flip
                        // (padded out for a finger below lg)
                        className="text-[max(13px,calc(var(--u)*14))] sm:max-lg:text-[clamp(15px,1.9vw,19px)] font-medium text-black max-lg:[&>a]:relative max-lg:[&>a]:after:absolute max-lg:[&>a]:after:-inset-x-1.5 max-lg:[&>a]:after:-inset-y-3 max-lg:[&>a]:after:content-['']"
                      >
                        <RunLink href={url}>{label} ↗</RunLink>
                      </dd>
                    ))}
                  </div>
                )}
              </dl>
            ))}
          </div>
        </div>
      </section>

      {/* The pictures: as the cover, these run to the panel's
          sides and keep their own proportions, uncropped, each card 4 below
          the last one; the grey around the cards is solid, so the foot
          underneath doesn't show through */}
      {rowsOf(p.gallery).map((row) => (
        // Keyed by project: the next project gets fresh nodes, never the
        // last one's (whose fade, reverted, would leave them hidden).
        <section
          key={`${index}-${row[0].k}`}
          className="relative z-[1] flex flex-col gap-1.5 bg-background pt-1 max-lg:pt-1.5 sm:flex-row lg:gap-1"
        >
          {row.map(({ pic, k }) => (
            <div
              key={k}
              data-pic={k}
              className={`${CARD_CORNER} relative w-full ${row.length > 1 ? "sm:w-0" : ""} overflow-clip bg-[#e4e4e4] ${"img" in pic ? FRAME : "play" in pic && pic.play in PLAY_SHAPE ? PLAY_SHAPE[pic.play] : "site" in pic && pic.site.desktopOnly ? "aspect-[16/10] max-lg:aspect-[4/3]" : "aspect-[16/10] max-lg:aspect-[3/4.6] sm:max-lg:aspect-[4/3]"}`}
              style={"img" in pic ? frameOf(pic) : undefined}
            >
              <div className="absolute inset-0">
                {"site" in pic ? (
                  <SiteMockup site={pic.site} />
                ) : "app" in pic ? (
                  <AppMockup app={pic.app} />
                ) : "play" in pic ? (
                  pic.play === "eva" ? (
                    <EvaPlay />
                  ) : pic.play === "vietson" ? (
                    <VietsonFooter />
                  ) : pic.play === "tesla-intro" ? (
                    <TeslaIntro />
                  ) : pic.play === "tesla-footer" ? (
                    <TeslaFooter />
                  ) : (
                    <OreePlay />
                  )
                ) : (
                  <div
                    className={pic.parallax ? "drift-tall" : "absolute inset-0"}
                  >
                    <Image
                      src={pic.img}
                      alt={`${p.name}, picture ${k + 1}`}
                      fill
                      sizes={row.length > 1 ? HALF_SIZES : STUDY_SIZES}
                      decoding="sync" // no blank flash when it's drawn again (iOS)
                      loading={k < 2 ? "eager" : "lazy"} // the first ones are there at once
                      className="object-cover"
                    />
                    {pic.video && <CardVideo src={pic.video} />}
                  </div>
                )}
              </div>
            </div>
          ))}
        </section>
      ))}

      {/* The foot: the next project, and the ring. 60% of the panel high (70% below lg),
          pinned to the bottom under the pictures: the last one slides up off
          it, revealing it */}
      <section
        data-foot
        className="sticky bottom-0 z-0 h-[60%] max-lg:h-[70%] bg-background pt-1 max-lg:pt-1.5"
      >
        {/* Figma 60:2726 (but 60% of the panel high), edge to edge in the
            panel: once it's in view the panel's own frame shows round it
            (components/panel-frame.tsx), so it lines up with the sidebar's
            cards: one row — "Next project", the ring (120,
            its percentage Sixrow 32), the project's name — 32 apart. Below lg they stack: "Next
            project" over the ring, the name under it, the ring centred */}
        <div className="flex size-full items-center justify-center gap-[max(16px,calc(var(--u)*32))] px-4 max-lg:flex-col max-lg:gap-8">
          <p className="flex-1 text-right max-lg:flex max-lg:items-end font-ui text-[max(12px,calc(var(--u)*14))] leading-none tracking-[-0.01em] text-black/40">
            Next project
          </p>
          <button
            type="button"
            onClick={() => leaveRef.current()}
            aria-label={`Next project: ${reel[next].name}`}
            className="group relative grid cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            style={{
              width: `max(88px, calc(${RING} * var(--u)))`,
              height: `max(88px, calc(${RING} * var(--u)))`,
            }}
          >
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 size-full"
              aria-hidden
            >
              <circle
                cx="50"
                cy="50"
                r="49"
                fill="none"
                stroke="var(--foreground)"
                strokeOpacity="0.1"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
              <circle
                data-arc
                cx="50"
                cy="50"
                r="49"
                fill="none"
                stroke="var(--accent)"
                // In the 100 box (1 px at 120 across). No non-scaling
                // stroke here: with it, Chrome measures the dashes on screen
                // and the arc starts in the wrong place.
                strokeWidth="0.85"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset="100"
                transform="rotate(-90 50 50)" // from 12 o'clock, clockwise
              />
            </svg>
            <span
              data-pct
              aria-hidden
              className="font-pixel text-[max(22px,calc(var(--u)*32))] leading-none font-medium tracking-[0.02em] text-accent tabular-nums"
            >
              0%
            </span>
          </button>
          <p className="flex-1 max-lg:text-center font-pixel text-[max(14px,calc(var(--u)*16))] leading-none font-bold tracking-[0.02em] text-black uppercase">
            {reel[next].name}
          </p>
        </div>
      </section>
    </div>
  );
}
