"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { useNear } from "@/components/use-near";

// Two sections of Tesla Education's website, as they move online
// (demo-tesla.webflow.io):
// - TeslaIntro: the sentence lights up letter by letter while scrolling,
//   then the orange arches rise from below;
// - TeslaFooter: an arch springs up under the mouse and its name turns
//   white, links draw their line and arrow, the buttons answer.
//
// Positions and timings are the website's at 1920 px wide, times --e: each
// card is one picture of it, scaled as a whole on every screen. The words are
// pictures too, 2x: the website's font isn't ours to pass on.

const DIR = "/images/work/tesla/live";
const SITE = "https://demo-tesla.webflow.io/";
const ABOUT = `${SITE}about-us`;
const SPRING = "ease-[cubic-bezier(.2,.8,.2,1.6)]";
const POP =
  "transition-transform duration-[400ms] ease-[cubic-bezier(.17,.67,.3,1.33)]";
const FOCUS =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const e = (n: number) => `calc(var(--e) * ${n})`;
const box = (x: number, y: number, w: number, h: number): CSSProperties => ({
  position: "absolute",
  left: e(x),
  top: e(y),
  width: e(w),
  height: e(h),
});

/** Words (or an icon) from the website, where they are on it. */
function Bit({
  src,
  alt = "",
  at: [x, y, w, h],
  className = "",
}: {
  src: string;
  alt?: string;
  at: [x: number, y: number, w: number, h: number];
  className?: string;
}) {
  return (
    <Image
      src={`${DIR}/${src}.webp`}
      alt={alt}
      width={w * 2}
      height={h * 2}
      unoptimized
      loading="eager"
      draggable={false}
      className={`max-w-none ${className}`}
      style={box(x, y, w, h)}
    />
  );
}

const ARROW = (
  <svg
    viewBox="0 0 16 16"
    aria-hidden
    fill="none"
    stroke="currentColor"
    strokeWidth="1.3"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="block size-full"
  >
    <path d="M4.667 11.333l6.666-6.666M4.667 4.667h6.666v6.666" />
  </svg>
);

/** The orange button: on hover its arrow jumps from the right to the left. */
function Button({
  at: [x, y, w],
  href,
  label,
  text,
}: {
  at: [x: number, y: number, w: number];
  href: string;
  label: string;
  /** Its words: the picture, and its size. */
  text: [src: string, w: number];
}) {
  const dot = `absolute grid place-items-center rounded-full bg-white text-[#0042c0] ${POP}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className={`group/btn rounded-full ${FOCUS}`}
      style={box(x, y, w, 48)}
    >
      <span
        className={`absolute inset-0 rounded-full bg-[#f8a932] group-hover/btn:scale-105 ${POP}`}
      />
      <span
        className={`${dot} scale-0 group-hover/btn:scale-100`}
        style={box(4, 8, 32, 32)}
      >
        <span style={{ width: e(16) }}>{ARROW}</span>
      </span>
      <span
        className={`absolute inset-0 group-hover/btn:translate-x-[calc(var(--e)*32)] ${POP}`}
      >
        <Bit src={text[0]} at={[18, 10, text[1], 28]} />
      </span>
      <span
        className={`${dot} group-hover/btn:scale-0`}
        style={box(w - 40, 8, 32, 32)}
      >
        <span style={{ width: e(16) }}>{ARROW}</span>
      </span>
    </a>
  );
}

// The sentence's lines: letters in each, and where it ends
const SENTENCE =
  "Tesla Education is an international learning environment where students are encouraged to explore, create, and develop independent thinking. With the International Baccalaureate (IB) program and a team of experienced international teachers, Tesla provides a solid foundation for students to develop academically, skillfully, and personally.";
const LINES: [letters: number, end: number][] = [
  [51, 1284],
  [48, 1330],
  [49, 1258],
  [46, 1264],
  [55, 1359],
  [55, 1324],
  [2, 61],
];
const LINE = 52.8;
const EDGE = 40; // px over which a letter goes from faint to lit
const FALL = 488; // px the arches rise

export function TeslaIntro() {
  const stage = useRef<HTMLDivElement>(null);

  // Tied to the case study's own scroll: faint as the card comes in, all lit
  // and the arches up once it's in the middle.
  useGSAP(
    () => {
      const el = stage.current;
      const study = el?.closest<HTMLElement>("[role=dialog]");
      if (!el || !study) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: el,
            scroller: study,
            start: "top 80%",
            end: "center center",
            scrub: 0.4,
          },
        });
        const letters = LINES.reduce((n, [k]) => n + k, 0);
        let from = 0;
        gsap.utils.toArray<HTMLElement>("[data-lit]", el).forEach((line, i) => {
          const share = (LINES[i][0] / letters) * 0.85;
          tl.fromTo(
            line,
            { "--to": -EDGE },
            { "--to": LINES[i][1], duration: share },
            from,
          );
          from += share;
        });
        tl.fromTo(
          "[data-arches]",
          { y: () => (el.offsetWidth / 1920) * FALL },
          { y: 0, duration: 0.6 },
          0.4,
        );
      });
    },
    { scope: stage },
  );

  return (
    <div
      ref={stage}
      role="group"
      aria-label="Tesla Education's introduction, interactive"
      className="@container-size absolute inset-0 overflow-clip bg-[#fffefa]"
    >
      <div className="absolute inset-0 [--e:calc(100cqw/1920)]">
        <Bit
          src="words"
          alt={SENTENCE}
          at={[32, 8, 1393, 370]}
          className="opacity-20"
        />
        {LINES.map((_, i) => (
          <div
            key={i}
            data-lit
            aria-hidden
            // The whole picture each time, so every line lands on the same px
            style={
              {
                ...box(32, 8, 1393, 370),
                clipPath: `inset(${((i * LINE) / 370) * 100}% 0 ${Math.max(0, 100 - (((i + 1) * LINE) / 370) * 100)}%)`,
                "--to": 1393,
                maskImage: `linear-gradient(to right, #000 calc(var(--e) * var(--to)), transparent calc(var(--e) * (var(--to) + ${EDGE})))`,
              } as CSSProperties
            }
          >
            <Bit src="words" at={[0, 0, 1393, 370]} />
          </div>
        ))}
        <Button
          at={[32, 425.6, 171]}
          href={ABOUT}
          label="About us"
          text={["about", 75]}
        />
        <a
          href={SITE}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Explore the curriculum"
          className={`group/link text-[#0042c0] ${FOCUS}`}
          style={box(239, 433.6, 204, 32)}
        >
          <Bit src="explore" at={[-2, 2, 168, 28]} />
          {/* The line runs out on the right and in again from the left */}
          <span
            className="overflow-clip"
            style={{ ...box(0, 27, 163.5, 1), minHeight: 1 }}
          >
            <span className="absolute inset-0 bg-current group-hover/link:translate-x-[106%] group-hover/link:transition-transform group-hover/link:duration-[650ms] group-hover/link:ease-[cubic-bezier(.6,0,.3,1)]" />
            <span className="absolute inset-0 -translate-x-[106%] bg-current group-hover/link:translate-x-0 group-hover/link:transition-transform group-hover/link:delay-150 group-hover/link:duration-[650ms] group-hover/link:ease-[cubic-bezier(.6,0,.3,1)]" />
          </span>
          <span className="overflow-clip" style={box(171.5, 0, 32, 32)}>
            <span
              className="transition-transform duration-[400ms] group-hover/link:translate-x-[200%] group-hover/link:-translate-y-[200%]"
              style={box(8, 8, 16, 16)}
            >
              {ARROW}
            </span>
            <span
              className="-translate-x-[200%] translate-y-[200%] transition-transform duration-[400ms] group-hover/link:translate-none"
              style={box(8, 8, 16, 16)}
            >
              {ARROW}
            </span>
          </span>
        </a>

        <div
          data-arches
          className="will-change-transform"
          style={box(0, 634, 1920, 490)}
        >
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="bg-[#f8a932]"
              style={{
                ...box(i * 480, 0, 480, 300),
                borderRadius: `${e(240)} ${e(240)} 0 0`,
              }}
            />
          ))}
          <span
            className="bg-[#f8a932]"
            style={{ ...box(0, 240, 1920, 0), height: "100%" }}
          />
          <span
            className="rounded-full bg-white"
            style={box(32, 392, 147.6, 33.2)}
          >
            <span
              className="bg-[#f8a932]"
              style={{ ...box(12, 13.6, 6, 6), borderRadius: e(2) }}
            />
            <Bit src="label" at={[48, 8, 86, 18]} />
          </span>
          <Bit
            src="title"
            alt="Why parents choose Tesla"
            at={[381, 390, 695, 57]}
          />
        </div>
      </div>
    </div>
  );
}

// The footer's links: where their words are
const LINKS: [x: number, y: number, w: number, arrow: boolean][] = [
  [617, 65.4, 71, true],
  [617, 97.4, 81, true],
  [617, 129.4, 87, true],
  [617, 161.4, 88, true],
  [617, 193.4, 99, true],
  [968, 65.4, 125, true],
  [968, 97.4, 175, true],
  [968, 129.4, 68, true],
  [968, 161.4, 132, true],
  [968, 193.4, 138, true],
  [1830, 337.4, 58, false],
  [1785, 369.4, 103, false],
];
const FOOTER_TEXT =
  "Tesla Education Group. Menu: About us, Admission, Academics, Student life, School news. About us: Mission & Vision, Leadership & Teachers, Facilities, Tesla Community, Public Disclosures. 171B Hoang Hoa Tham, Ward 13, Tan Binh District, Ho Chi Minh City.";
// The arches: name, the pill's left and width, the icon's height, the words'
const SOCIALS: [
  name: string,
  left: number,
  width: number,
  icon: number,
  text: number,
][] = [
  ["Youtube", 117.1, 149.7, 22.1, 82],
  ["Facebook", 110.8, 162.5, 32, 95],
  ["Zalo", 136.4, 111.3, 32, 44],
  ["Tiktok", 128, 128, 32, 60],
  ["Instagram", 109.9, 164.1, 32, 97],
];
const TURN = 1400; // ms an arch stays up by itself, on touch screens

export function TeslaFooter() {
  const stage = useRef<HTMLDivElement>(null);
  const { near, seen } = useNear(stage);
  const [up, setUp] = useState(-1);

  // Touch screens have no mouse: the arches take turns.
  useEffect(() => {
    if (!seen || !window.matchMedia("(hover: none)").matches) return;
    if (!window.matchMedia(MOTION_OK).matches) return;
    let i = -1;
    const t = window.setInterval(() => {
      i = (i + 1) % SOCIALS.length;
      setUp(i);
    }, TURN);
    return () => {
      window.clearInterval(t);
      setUp(-1);
    };
  }, [seen]);

  return (
    <div
      ref={stage}
      role="group"
      aria-label="Tesla Education's footer, interactive"
      className="@container-size absolute inset-0 overflow-clip bg-[#002c84]"
    >
      {near && (
        <div className="absolute inset-0 [--e:calc(100cqw/1920)]">
          <Bit src="bg" at={[0, 0, 1920, 1091]} />
          <div className="absolute inset-0 bg-[linear-gradient(#002c84_24.49%,#002878f5_33.99%,#00236acc_51.89%,#00236a00)]" />
          <Bit src="text" alt={FOOTER_TEXT} at={[0, 0, 1920, 430]} />
          {LINKS.map(([x, y, w, arrow]) => (
            <span
              key={`${x}-${y}`}
              className="group/link cursor-pointer text-white"
              style={box(x, y, w, 24)}
            >
              <span className="absolute inset-x-0 bottom-0 h-px origin-right scale-x-0 bg-current transition-transform duration-500 ease-[cubic-bezier(.59,.23,.22,.96)] group-hover/link:origin-left group-hover/link:scale-x-100" />
              {arrow && (
                <span
                  className="opacity-0 transition-opacity duration-[400ms] group-hover/link:opacity-100"
                  style={box(w + 4, 4, 16, 16)}
                >
                  {ARROW}
                </span>
              )}
            </span>
          ))}
          <a
            href={SITE}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Apply"
            className={`rounded-full border border-white/40 transition-colors duration-[400ms] hover:bg-black/10 ${FOCUS}`}
            style={box(1527.3, 42, 73.4, 46)}
          />
          <a
            href={SITE}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="School Tour"
            className={`rounded-full bg-white transition-colors duration-[400ms] hover:bg-white/80 ${FOCUS}`}
            style={box(1608.6, 42, 117, 46)}
          />
          <Bit
            src="apply"
            at={[1542, 52.2, 44, 25]}
            className="pointer-events-none"
          />
          <Bit
            src="tour"
            at={[1623, 52.2, 87, 25]}
            className="pointer-events-none"
          />
          <Button
            at={[1733.6, 42, 154.4]}
            href={SITE}
            label="Inquire"
            text={["inquire", 59]}
          />

          {SOCIALS.map(([name, left, width, icon, text], i) => (
            <div
              key={name}
              data-up={up === i || undefined}
              className="group/arch cursor-pointer"
              style={box(i * 384, 766, 384, 325)}
            >
              <span
                className={`transition-transform duration-[400ms] group-hover/arch:-translate-y-[calc(var(--e)*27)] group-data-up/arch:-translate-y-[calc(var(--e)*27)] ${SPRING}`}
                style={box(0, 37.8, 384, 288)}
              >
                <span
                  className="absolute inset-0 bg-[#f8a932]"
                  style={{ borderRadius: `${e(192)} ${e(192)} 0 0` }}
                />
              </span>
              <span
                className="bg-[#f8a932]"
                style={box(-0.5, 228.8, 385, 97)}
              />
              <span
                className={`rounded-full transition-[translate,background-color] duration-[200ms,400ms] group-hover/arch:-translate-y-[calc(var(--e)*5.4)] group-hover/arch:bg-white group-data-up/arch:-translate-y-[calc(var(--e)*5.4)] group-data-up/arch:bg-white ${SPRING}`}
                style={box(left, 228.8, width, icon + 16)}
              >
                <Bit src={`i${i}`} at={[8, 8, 32, icon]} />
                <Bit
                  src={`s${i}`}
                  alt={name}
                  at={[50, (icon + 16) / 2 - 13, text, 26]}
                />
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
