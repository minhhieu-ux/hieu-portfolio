"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { play } from "@/lib/sound";
import { coverFit, kindOf, projects } from "@/lib/work";
import { useLeave } from "@/lib/leave";
import { grow, isWhole, ratioOf, tabsRoom, type Box } from "@/lib/grow";
import { whenLoaded } from "@/lib/preload";
import { workOpen } from "@/lib/work-open";
import { CardLoop } from "./card-loop";
import { STUDY_SIZES, WorkDetail } from "./work-detail";

// All projects (Figma 69:3939). Every project once, in three columns,
// 4 apart, running to the panel's sides; each column has its own run of
// heights (Figma: 350·509·350·350 / 509·509·350·389 / 389·509·389·509) so
// the columns stagger. Phones: one column, tablets: two,
// in order, every picture 4:3 with its line always shown (from the design
// review: big tap targets, nothing behind a hover).
// A card (Figma 70:5957): at rest only its cover, rounded
// 16 (some flick through a few pictures, card-loop.tsx); on
// hover the cover gives up room at the bottom and one line comes in
// 8 below it (Instrument Sans 14): the name (Medium) and, at 40%, the kind
// of project on the left half; the year and the role on the right half.
// (Touch screens, with no hover, always show the line.) Over a card the
// "View project" pill follows the pointer, as on Work. Click a card: its
// cover opens out, from where it is, to the whole panel and becomes the
// case study, right here (as on Work); back or Esc shrinks it into its card
// again (the card of the project shown, if "Next project" moved on). Close (top right) returns to Work. (The
// "I want to see" search of the Figma comes later.)
// Figma px, a card with its caption, column by column.
const HEIGHTS = [
  [350, 509, 350, 350],
  [509, 509, 350, 389],
  [389, 509, 389, 509],
];
const COLUMNS = 3;
const OPEN_TIME = 0.9; // s, as Work's

const MOTION = () => window.matchMedia(MOTION_OK).matches;

const unit = (el: HTMLElement) =>
  parseFloat(getComputedStyle(el).getPropertyValue("--u")) || 1;
// The site's one card corner (globals.css), in CSS px.
const corner = (el: HTMLElement) =>
  (parseFloat(getComputedStyle(el).getPropertyValue("--r-card")) || 16) *
  unit(el);

// The study's cover is the card's picture at the panel's size: another file.
// Fetched as soon as the card is pointed at or pressed.
const fetchLarge = (cover: HTMLElement) => {
  const img = cover.querySelector("img");
  if (!img?.srcset) return;
  const large = new window.Image();
  large.sizes = STUDY_SIZES;
  large.srcset = img.srcset;
};

// Once a copy's picture can paint (at most a moment): only then may what's
// under it go, or the card would blink white.
const painted = (copy: HTMLElement) =>
  Promise.race([
    copy
      .querySelector("img")
      ?.decode()
      .catch(() => {}),
    new Promise((r) => window.setTimeout(r, 400)),
  ]);

export function AllWork() {
  const ref = useRef<HTMLDivElement>(null);
  const leave = useLeave();
  const shown = projects.map((p, i) => ({ p, i, n: i }));
  // Dealt round the columns in order, so the first ones sit across the top.
  const columns = Array.from({ length: COLUMNS }, (_, c) =>
    shown.filter((_, k) => k % COLUMNS === c),
  );

  // The open case study (a slot of `reel`), shown over the panel.
  const [detail, setDetail] = useState<number | null>(null);
  const [panel, setPanel] = useState<HTMLElement | null>(null);
  const busy = useRef(false); // a cover on its way out or home
  const hideTag = useRef(() => {});
  // The open project's cover, full panel, under its study for as long as
  // that's open: the study fades in over it (its own, larger picture may
  // still be loading), and the cards never show through.
  const under = useRef<HTMLElement | null>(null);
  const lay = (el: HTMLElement | null) => {
    if (under.current !== el) under.current?.remove();
    under.current = el;
  };
  const scroller = () => ref.current?.closest("section") ?? null;

  // A copy of a card's cover, laid over the panel at the card's place.
  const fly = (cover: HTMLElement, host: HTMLElement) => {
    const r = cover.getBoundingClientRect();
    const h = host.getBoundingClientRect();
    const copy = cover.cloneNode(true) as HTMLElement;
    copy.removeAttribute("data-cover");
    Object.assign(copy.style, {
      position: "absolute",
      left: `${r.left - h.left}px`,
      top: `${r.top - h.top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
      margin: "0",
      zIndex: "9",
      pointerEvents: "none",
    });
    const img = copy.querySelector("img");
    // The card shows through until it paints (a logo keeps its colour, which
    // fills the frame round it)
    if (!isWhole(img)) copy.style.background = "none";
    if (img) {
      img.style.transform = "none";
      img.loading = "eager";
      img.decoding = "sync";
    }
    host.appendChild(copy);
    return copy;
  };

  // A copy at the panel's full size, taken from one place to another by
  // transforms (lib/grow.ts); `end` once it's there.
  const glide = (
    copy: HTMLElement,
    host: HTMLElement,
    card: Box & { r: number },
    out: boolean,
    duration: number,
    end: () => void,
  ) => {
    const full = { w: host.clientWidth, h: host.clientHeight + tabsRoom() };
    const img = copy.querySelector("img");
    const ratio = ratioOf(img);
    const r1 = corner(host);
    Object.assign(copy.style, {
      left: "0",
      top: "0",
      width: `${full.w}px`,
      height: `${full.h}px`,
      willChange: "transform",
    });
    if (img) {
      img.style.willChange = "transform";
      img.style.transition = "none"; // (the card's hover zoom eases its own)
    }
    const at = { p: out ? 0 : 1 };
    const place = () => {
      const { p } = at;
      const { sx, sy } = grow(
        copy,
        img,
        full,
        {
          x: card.x * (1 - p),
          y: card.y * (1 - p),
          w: card.w + (full.w - card.w) * p,
          h: card.h + (full.h - card.h) * p,
        },
        ratio,
        1,
        isWhole(img),
      );
      const r = card.r + (r1 - card.r) * p;
      copy.style.borderRadius = `${(r / sx).toFixed(2)}px / ${(r / sy).toFixed(2)}px`;
    };
    place();
    gsap.to(at, {
      p: out ? 1 : 0,
      duration: MOTION() ? duration : 0,
      ease: "expo.inOut",
      onUpdate: place,
      onComplete: end,
    });
    return full;
  };

  // Fills the panel, where the study's own cover will be.
  const fill = (host: HTMLElement) => ({
    left: 0,
    top: 0,
    width: "100%",
    height: "100%",
    borderRadius: corner(host),
  });

  // "Next project": its cover goes under the study in place of this one's.
  const goOn = (i: number) => {
    const cover = ref.current?.querySelector<HTMLElement>(
      `[data-cover="${i % projects.length}"]`,
    );
    if (cover && panel) {
      fetchLarge(cover);
      const copy = fly(cover, panel);
      gsap.set(copy, fill(panel));
      void painted(copy).then(() => {
        if (!under.current) return copy.remove(); // closed meanwhile
        lay(copy);
        setDetail(i);
      });
    } else setDetail(i);
  };

  const openAt = async (i: number, cover: HTMLElement) => {
    const host = document.querySelector<HTMLElement>("[data-site-panel]");
    const sc = scroller();
    if (!host || !sc || busy.current || detail !== null) return;
    busy.current = true;
    hideTag.current();
    play("open");
    workOpen.aside(true);
    sc.style.overflowY = "hidden"; // the cards hold still underneath
    fetchLarge(cover);
    const copy = fly(cover, host);
    lay(copy);
    await painted(copy);
    if (under.current !== copy) return; // left the page meanwhile
    // Whatever picture the card's loop was on melts into the cover
    gsap.to(copy.querySelectorAll("[data-loop]"), {
      autoAlpha: 0,
      duration: MOTION() ? 0.35 : 0,
      ease: "none",
    });
    cover.style.visibility = "hidden";
    const h = host.getBoundingClientRect();
    const r = cover.getBoundingClientRect();
    const card = {
      x: r.left - h.left,
      y: r.top - h.top,
      w: r.width,
      h: r.height,
      r: parseFloat(getComputedStyle(cover).borderTopLeftRadius) || 0,
    };
    const full = glide(copy, host, card, true, OPEN_TIME, () => {
      // Keeps to the panel if it resizes (never shorter than it got: the tab
      // bar is still to fold).
      copy.style.width = "100%";
      copy.style.height = `max(100%, ${full.h}px)`;
      copy.style.borderRadius = `${corner(host)}px`;
      setPanel(host);
      setDetail(i);
      cover.style.visibility = "";
      busy.current = false;
    });
  };

  const close = useCallback(async () => {
    const host = panel;
    const sc = scroller();
    const root = ref.current;
    if (!host || !sc || !root || busy.current || detail === null) return;
    busy.current = true;
    const at = detail % projects.length;
    // The card of the project shown: the one that opened it if still in
    // view, else the first, brought into view (the cards are behind).
    const covers = [
      ...root.querySelectorAll<HTMLElement>(`[data-cover="${at}"]`),
    ];
    const h = host.getBoundingClientRect();
    const cover =
      covers.find((c) => {
        const r = c.getBoundingClientRect();
        return r.bottom > h.top && r.top < h.bottom;
      }) ?? covers[0];
    if (!cover) return;
    const r0 = cover.getBoundingClientRect();
    if (r0.bottom <= h.top || r0.top >= h.bottom)
      sc.scrollTo({
        top: sc.scrollTop + r0.top - h.top - (h.height - r0.height) / 2,
        behavior: "instant",
      });
    const study = host.querySelector<HTMLElement>("[role=dialog]");
    const copy = fly(cover, host);
    const r = cover.getBoundingClientRect();
    gsap.set(copy, fill(host));
    copy.style.zIndex = "11"; // over the study, which steps aside
    await painted(copy);
    if (!root.isConnected) return copy.remove(); // left the page meanwhile
    lay(null);
    if (study) {
      gsap.killTweensOf(study);
      study.style.visibility = "hidden";
    }
    cover.style.visibility = "hidden";
    play("close");
    const card = {
      x: r.left - h.left,
      y: r.top - h.top,
      w: r.width,
      h: r.height,
      r: parseFloat(getComputedStyle(cover).borderTopLeftRadius) || 0,
    };
    // (measured with the tab bar still folded, before it comes back)
    glide(copy, host, card, false, OPEN_TIME * 0.85, () => {
      cover.style.visibility = "";
      copy.remove();
      sc.style.overflowY = "";
      setDetail(null);
      busy.current = false;
    });
    workOpen.aside(false);
    workOpen.foot(false);
  }, [detail, panel]);

  // The sidebar's Work item and Esc close it; leaving the page, it's gone.
  useEffect(() => {
    if (detail === null) return;
    workOpen.set(detail);
    const off = workOpen.onClose(close);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      off();
      window.removeEventListener("keydown", onKey);
    };
  }, [detail, close]);
  useEffect(
    () => () => {
      under.current?.remove();
      under.current = null;
      workOpen.set(null);
      workOpen.aside(false);
      workOpen.foot(false);
    },
    [],
  );

  // Each card fades up the first time it comes into view.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const root = ref.current;
        const scroller = root?.closest("section");
        if (!root || !scroller) return;
        const cards = gsap.utils.toArray<HTMLElement>("[data-card-in]", root);
        gsap.set(cards, { autoAlpha: 0, y: 60 });
        // (after the preloader on a first load)
        return whenLoaded(
          () =>
            void ScrollTrigger.batch(cards, {
              scroller,
              start: "top 95%",
              once: true,
              onEnter: (batch) =>
                gsap.to(batch, {
                  autoAlpha: 1,
                  y: 0,
                  duration: 0.9,
                  ease: "power3.out",
                  stagger: 0.08,
                  overwrite: true,
                }),
            }),
        );
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  // "View project": over a card, the pill follows the pointer, just below
  // and right of its tip (as on Work).
  useGSAP(
    () => {
      const root = ref.current;
      const tag = root?.querySelector<HTMLElement>("[data-cursor]");
      if (!root || !tag || !matchMedia("(hover: hover)").matches) return;
      const tagX = gsap.quickTo(tag, "x", { duration: 0.35, ease: "power3" });
      const tagY = gsap.quickTo(tag, "y", { duration: 0.35, ease: "power3" });
      let on = false;
      const show = (next: boolean) => {
        if (next === on) return;
        on = next;
        gsap.to(tag, {
          autoAlpha: next ? 1 : 0,
          scale: next ? 1 : 0.6,
          duration: next ? 0.3 : 0.2,
          ease: next ? "back.out(2)" : "power2.in",
          overwrite: "auto",
        });
      };
      const move = (e: PointerEvent) => {
        const over = (e.target as Element | null)?.closest("[data-card-link]");
        const r = root.getBoundingClientRect();
        const u =
          parseFloat(getComputedStyle(root).getPropertyValue("--u")) || 1;
        const x = e.clientX - r.left + 14 * Math.max(u, 0.75);
        const y = e.clientY - r.top + 18 * Math.max(u, 0.75);
        if (!on) gsap.set(tag, { x, y });
        tagX(x);
        tagY(y);
        show(!!over);
      };
      const leave = () => show(false);
      hideTag.current = leave;
      root.addEventListener("pointermove", move);
      root.addEventListener("pointerleave", leave);
      return () => {
        root.removeEventListener("pointermove", move);
        root.removeEventListener("pointerleave", leave);
      };
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className="relative flex min-h-full flex-col">
      {/* "View project" (Figma 61:3007): as on Work */}
      <div
        data-cursor
        aria-hidden
        className="pointer-events-none invisible absolute top-0 left-0 z-20 flex h-[max(28px,calc(var(--u)*32))] items-center rounded-full bg-white px-[max(12px,calc(var(--u)*16))] font-ui text-[max(12px,calc(var(--u)*14))] leading-none font-medium tracking-[-0.01em] whitespace-nowrap text-black"
      >
        View project
      </div>
      {/* Close, back to Work: glass over the pictures, as the case study's
          back button. Desktop only: phones and tablets have the Work tab */}
      <div className="pointer-events-none sticky top-0 z-10 h-0 max-lg:hidden">
        <Link
          href="/"
          aria-label="Close all projects"
          onClick={(e) => {
            play("close");
            leave(e, "/");
          }}
          className="pointer-events-auto absolute top-3 right-3 flex size-10 min-h-[40px] min-w-[40px] items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-[calc(var(--u)*10)] transition-colors duration-200 hover:bg-white hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
            <path
              d="m4 4 8 8M12 4l-8 8"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
      </div>

      {/* Below lg the cards run to the panel's sides and top, as wide as
          the header and the tab bar */}
      <div className="flex flex-1 items-start gap-1 pb-1 max-lg:grid max-lg:grid-cols-1 max-lg:gap-1.5 sm:max-lg:grid-cols-2">
        {columns.map((col, c) => (
          <ul
            key={c}
            className="flex min-w-0 flex-1 flex-col gap-1 max-lg:contents"
          >
            {col.map(({ p, i, n }, k) => {
              const h = HEIGHTS[c][k % HEIGHTS[c].length];
              return (
                <li key={n} data-card-in style={{ order: n }}>
                  <Link
                    href={`/?p=${i}`}
                    data-card-link
                    onClick={(e) => {
                      // A new tab / window: let the link do it
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button)
                        return;
                      e.preventDefault();
                      const cover =
                        e.currentTarget.querySelector<HTMLElement>(
                          "[data-cover]",
                        );
                      if (cover) openAt(i, cover);
                    }}
                    onPointerEnter={(e) => {
                      const cover =
                        e.currentTarget.querySelector<HTMLElement>(
                          "[data-cover]",
                        );
                      if (cover) fetchLarge(cover);
                    }}
                    className="group flex flex-col outline-none lg:h-[calc(var(--u)*var(--h))]"
                    style={{ "--h": h } as React.CSSProperties}
                  >
                    <span
                      data-cover={i}
                      className="relative block min-h-0 flex-1 max-lg:aspect-[4/3] max-lg:flex-none overflow-clip rounded-card bg-white [corner-shape:squircle]"
                      style={{ backgroundColor: p.flat }}
                    >
                      <Image
                        src={p.cover}
                        alt=""
                        fill
                        decoding="sync" // no blank flash when it's drawn again (iOS)
                        sizes="(min-width: 1024px) and (orientation: landscape) 25vw, 100vw"
                        style={coverFit(p)}
                        className="transition-transform duration-700 ease-out group-hover:scale-[1.03] group-focus-visible:scale-[1.03]"
                      />
                      {p.loop && (
                        <CardLoop
                          loop={p.loop}
                          index={i}
                          paused={detail !== null}
                        />
                      )}
                    </span>
                    {/* The line: folded away at rest, opens on hover */}
                    <span className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:grid-rows-[1fr] group-focus-visible:grid-rows-[1fr] [@media(hover:none)]:grid-rows-[1fr]">
                      <span className="min-h-0 overflow-hidden">
                        <span className="flex items-center gap-2 pt-2 pb-[calc(var(--u)*16)] max-lg:pb-2 sm:max-lg:px-2 font-ui text-[max(12px,calc(var(--u)*14))] sm:max-lg:text-[clamp(14px,1.75vw,18px)] leading-[1.3] whitespace-nowrap text-ink opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-hover:delay-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100">
                          <span className="flex min-w-0 flex-1 items-center gap-1 max-lg:flex-col max-lg:items-start max-lg:gap-0">
                            <span className="max-w-full truncate font-medium">
                              {p.name}
                            </span>
                            <span className="max-w-full truncate opacity-40 max-lg:text-black max-lg:opacity-50">
                              {kindOf(p)}
                            </span>
                          </span>
                          <span className="flex min-w-0 flex-1 items-center justify-between gap-2 max-lg:flex-none max-lg:flex-col max-lg:items-end max-lg:gap-0">
                            <span>{p.year}</span>
                            <span className="truncate">{p.role}</span>
                          </span>
                        </span>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ))}
      </div>
      {detail !== null &&
        panel &&
        createPortal(
          <WorkDetail index={detail} onClose={close} onNext={goOn} />,
          panel,
        )}
    </div>
  );
}
