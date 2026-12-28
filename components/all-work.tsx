"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal, flushSync } from "react-dom";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { play } from "@/lib/sound";
import { coverFit, kindOf, projects, slugOf } from "@/lib/work";
import { arriving, useLeave } from "@/lib/leave";
import { grow, isWhole, ratioOf, menuRoom, type Box } from "@/lib/grow";
import { isDesktop } from "@/lib/screen";
import { useDesktop } from "@/lib/use-desktop";
import { studyAt, studyClosed, useStudyUrl } from "@/lib/study-url";
import { workOpen } from "@/lib/work-open";
import { CardVideo, stillVideo } from "./card-video";
import { CornerCard, cornerCard, CornerIcon } from "./corner-card";
import { STUDY_SIZES, WorkDetail } from "./work-detail";
import { matches, WorkSearch } from "./work-search";

// All projects (Figma 69:3939). Every project once, in three columns,
// 4 apart, running to the panel's sides; each column has its own run of
// heights (Figma: 350·509·350·350 / 509·509·350·389 / 389·509·389·509) so
// the columns stagger. Phones: one column, tablets: two,
// in order, every picture 4:3 with its line always shown: the name and the
// kind of project, the year at the end (Figma 97:3837).
// A card (Figma 70:5957): at rest only its cover, rounded
// 16 (some play a video, card-video.tsx); on
// hover the cover gives up room at the bottom and one line comes in
// 8 below it (Instrument Sans 14): the name (Medium) and, at 40%, the kind
// of project on the left half; the year and the role on the right half.
// (Touch screens, with no hover, always show the line.) Over a card the
// "View project" pill follows the pointer, as on Work. Click a card: its
// cover opens out, from where it is, to the whole panel (below desktop: 4:3
// across its top, the cards fading out behind it) and becomes the
// case study, right here (as on Work); back or Esc shrinks it into its card
// again (the card of the project shown, if "Next project" moved on). Close (top right) returns to Work.
// On phones and tablets this is Work itself (work-home.tsx), with a search
// over its foot (work-search.tsx).
// Figma px, a card with its caption, column by column.
const HEIGHTS = [
  [350, 509, 350, 350],
  [509, 509, 350, 389],
  [389, 509, 389, 509],
];
const COLUMNS = 3;
const PEEK = 72; // px of a card in view, below desktop, before it swings in (what the search and its fade cover)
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

// The open cover's size, as in the study: the whole panel on desktop, 4:3
// across it below.
const opened = (host: HTMLElement) => ({
  w: host.clientWidth,
  h: isDesktop() ? host.clientHeight + menuRoom() : (host.clientWidth * 3) / 4,
});

export function AllWork({ base }: { base: "/" | "/all" }) {
  const ref = useRef<HTMLDivElement>(null);
  const leave = useLeave();
  const [query, setQuery] = useState("");
  const found = query.trim()
    ? projects.map((p) => matches(p, query))
    : projects.map(() => true);
  const count = found.filter(Boolean).length;
  // Dealt round the columns in order, so the first ones sit across the top.
  // On desktop what's found is dealt afresh, or a column could stand empty.
  const desktop = useDesktop();
  const shown = projects.map((p, i) => ({ p, i, n: i }));
  if (desktop) shown.sort((a, b) => +found[b.i] - +found[a.i]);
  const columns = Array.from({ length: COLUMNS }, (_, c) =>
    shown.filter((_, k) => k % COLUMNS === c),
  );
  const search = (next: string) => {
    setQuery(next);
    // From the top, and every card in (some may not have come into view yet)
    scroller()?.scrollTo({ top: 0, behavior: "instant" });
    const cards = ref.current?.querySelectorAll("[data-card-in]");
    if (cards) gsap.set(cards, { autoAlpha: 1, y: 0, overwrite: true });
  };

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
  // Below desktop that cover is only 4:3, at the panel's top: this, the
  // panel's grey, hides the cards round and under it.
  const veil = useRef<HTMLElement | null>(null);
  const cloak = (host: HTMLElement) => {
    const el = document.createElement("div");
    el.className = "pointer-events-none absolute inset-0 bg-background";
    el.style.opacity = "0";
    host.appendChild(el);
    veil.current = el;
    return el;
  };
  // The cover on its way home, and which visit this is: leaving the page
  // half-way drops both.
  const home = useRef<HTMLElement | null>(null);
  const visit = useRef(0);
  const scroller = () => ref.current?.closest("section") ?? null;
  // Phones and tablets: each card's swing into place (below).
  const swings = useRef<{ li: HTMLElement; tween: gsap.core.Timeline }[]>([]);
  // What's in view lies straight, at once.
  const settle = useCallback(() => {
    const list = ref.current?.closest("section");
    const foot = list?.getBoundingClientRect().bottom ?? 0;
    for (const { li, tween } of swings.current)
      if (li.offsetParent && li.getBoundingClientRect().top < foot - PEEK)
        tween.progress(1);
  }, []);

  // A copy of a card's cover, laid over the panel at the card's place.
  const fly = (cover: HTMLElement, host: HTMLElement) => {
    const r = cover.getBoundingClientRect();
    const h = host.getBoundingClientRect();
    const copy = cover.cloneNode(true) as HTMLElement;
    copy.removeAttribute("data-cover");
    stillVideo(cover, copy);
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
    end: (full: { w: number; h: number }) => void,
    top = 0, // where the open cover stands (the study may be scrolled)
  ) => {
    const full = opened(host);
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
          y: card.y * (1 - p) + top * p,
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
      // (with reduced motion this is at once, before `glide` returns)
      onComplete: () => end(full),
    });
  };

  // Where the study's own cover will be.
  const fill = (host: HTMLElement) => ({
    left: 0,
    top: 0,
    width: "100%",
    ...(isDesktop()
      ? { height: "100%" }
      : { height: "auto", aspectRatio: "4 / 3" }),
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
        // Turned from desktop since it opened: nothing hides the cards yet.
        if (!isDesktop() && !veil.current) {
          const el = cloak(panel);
          el.style.zIndex = "8";
          el.style.opacity = "1";
        }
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
    // Still on its way in: it lies down first.
    const swing = swings.current.find(({ li }) => li.contains(cover))?.tween;
    if (swing && swing.progress() < 1) {
      await gsap.to(swing, { progress: 1, duration: 0.15, ease: "none" });
      if (!sc.offsetParent) return; // left the page meanwhile
    }
    const copy = fly(cover, host);
    lay(copy);
    await painted(copy);
    if (under.current !== copy) return; // left the page meanwhile
    // The card's video, stopped where it was, melts into the cover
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
    if (!isDesktop()) {
      const el = cloak(host);
      el.style.zIndex = "8"; // under the cover
      gsap.to(el, {
        opacity: 1,
        duration: MOTION() ? OPEN_TIME * 0.5 : 0,
        ease: "power1.inOut",
      });
    }
    glide(copy, host, card, true, OPEN_TIME, (full) => {
      if (under.current !== copy) return; // left the page meanwhile
      // Keeps to the panel if it resizes (never shorter than it got: the
      // menu may still be closing).
      gsap.set(copy, fill(host));
      if (isDesktop()) copy.style.height = `max(100%, ${full.h}px)`;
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
    const find = () => [
      ...root.querySelectorAll<HTMLElement>(`[data-cover="${at}"]`),
    ];
    let covers = find();
    // "Next project" may have led to one the search leaves out.
    if (covers[0] && !covers[0].offsetWidth) {
      flushSync(() => setQuery(""));
      covers = find(); // (dealt again)
    }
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
    settle();
    const study = host.querySelector<HTMLElement>("[role=dialog]");
    const done = () => {
      cover.style.visibility = "";
      veil.current?.remove();
      veil.current = null;
      sc.style.overflowY = "";
      setDetail(null);
      busy.current = false;
      studyClosed();
    };
    // Below desktop the grey comes up over the study's text and pictures,
    // then lifts off the cards. The cover goes home from where it stands;
    // scrolled out of view, there's nothing to fly: only the grey.
    if (study) study.style.overflowY = "hidden"; // no coasting on meanwhile
    const top = isDesktop() ? 0 : -(study?.scrollTop ?? 0);
    const flies = top > -opened(host).h;
    const copy = flies ? fly(cover, host) : null;
    home.current = copy;
    const now = visit.current;
    const r = cover.getBoundingClientRect();
    if (copy) {
      gsap.set(copy, { ...fill(host), y: top });
      copy.style.zIndex = "11"; // over the study, which steps aside
      // The study's own cover for phones, over the card's: it melts away on
      // the way home.
      const own = study?.querySelector<HTMLElement>("[data-mobile-cover]");
      if (own?.offsetWidth && getComputedStyle(own).opacity !== "0") {
        const top = own.cloneNode(true) as HTMLElement;
        copy.appendChild(top);
        gsap.to(top, {
          opacity: 0,
          duration: MOTION() ? 0.4 : 0,
          delay: MOTION() ? 0.15 : 0,
          ease: "none",
        });
      }
      await painted(copy);
      if (now !== visit.current) return; // left the page meanwhile
    }
    const old = veil.current; // (still hides the cards until the new one has)
    const grey = isDesktop() ? null : cloak(host);
    if (grey) {
      grey.style.zIndex = "10"; // over the study (it comes after it)
      await gsap.to(grey, {
        opacity: 1,
        duration: MOTION() ? 0.18 : 0,
        ease: "none",
      });
    }
    old?.remove();
    if (now !== visit.current) return;
    lay(null);
    if (study) {
      gsap.killTweensOf(study);
      study.style.visibility = "hidden";
    }
    play("close");
    workOpen.aside(false);
    workOpen.foot(false);
    if (grey)
      gsap.to(grey, {
        opacity: 0,
        duration: MOTION() ? 0.45 : 0,
        ease: "power1.inOut",
        onComplete: copy ? undefined : done,
      });
    if (!copy) return;
    cover.style.visibility = "hidden";
    const card = {
      x: r.left - h.left,
      y: r.top - h.top,
      w: r.width,
      h: r.height,
      r: parseFloat(getComputedStyle(cover).borderTopLeftRadius) || 0,
    };
    glide(
      copy,
      host,
      card,
      false,
      OPEN_TIME * 0.85,
      () => {
        copy.remove();
        home.current = null;
        if (now === visit.current) done();
      },
      top,
    );
  }, [detail, panel, settle]);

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
      veil.current?.remove();
      veil.current = null;
      home.current?.remove();
      home.current = null;
      visit.current++;
      workOpen.set(null);
      workOpen.aside(false);
      workOpen.foot(false);
    },
    [],
  );

  // Back from another page (the router keeps this one as it was): always the
  // list, from its top, never the study that was open or half open.
  useLayoutEffect(() => {
    const root = ref.current;
    const sc = root?.closest("section");
    if (!root || !sc) return;
    setDetail(null);
    busy.current = false;
    sc.style.overflowY = "";
    sc.scrollTop = 0;
    root
      .querySelectorAll<HTMLElement>("[data-cover]")
      .forEach((c) => (c.style.visibility = ""));
  }, []);

  // A project's own address (/infilogis): its card in the middle, and it
  // opens. So does the browser's forward button.
  const bring = (i: number) => {
    const cover = ref.current?.querySelector<HTMLElement>(
      `[data-cover="${i}"]`,
    );
    if (!cover) return;
    cover.scrollIntoView({ block: "center", behavior: "instant" });
    void openAt(i, cover);
  };
  const openAsked = useEffectEvent(bring);
  useStudyUrl(detail, base, {
    open: (i) => (detail === null ? bring(i) : goOn(i)),
    close: () => void close(),
  });
  useEffect(() => {
    const i = studyAt();
    // (on a desktop this list only stands in for Work until it's ready)
    if (i < 0 || (base === "/" && isDesktop())) return;
    const wait = gsap.delayedCall(MOTION() ? 0.3 : 0, () => openAsked(i));
    return () => void wait.kill();
  }, [base]);

  // Phones and tablets: a card swings in from the left as it comes up from
  // the foot: aslant and fading in, then straight, by itself, wherever the
  // scroll stops. Every time: off the foot again, it's set back. What's in
  // view from the start is straight already.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const root = ref.current;
        const scroller = root?.closest("section");
        if (!root || !scroller || desktop) return;
        swings.current = gsap.utils
          .toArray<HTMLElement>("[data-card-in]", root)
          .map((li) => {
            const card = li.firstElementChild;
            const tween = gsap
              .timeline({ paused: true })
              .fromTo(
                card,
                { xPercent: -30, rotation: 12, transformOrigin: "0% 0%" },
                { xPercent: 0, rotation: 0, duration: 1.1, ease: "power2.out" },
                0,
              )
              .fromTo(
                card,
                // (a trace, not none: it's drawn, its picture decoded, before
                // it swings in rather than as it starts to)
                { opacity: 0.01 },
                { opacity: 1, duration: 0.35, ease: "none" },
                0,
              );
            return { li, tween };
          });
        settle();
        for (const { li, tween } of swings.current) {
          const at = { trigger: li, scroller, end: "max" };
          ScrollTrigger.create({
            ...at,
            start: `top bottom-=${PEEK}`,
            onEnter: () => void tween.play(),
          });
          ScrollTrigger.create({
            ...at,
            start: "top bottom",
            onLeaveBack: () => void tween.pause(0),
          });
        }
      });
      return () => {
        swings.current = [];
        mm.revert();
      };
    },
    { scope: ref, dependencies: [desktop], revertOnUpdate: true },
  );
  // A search moves the cards: what it brings into view is straight.
  useEffect(() => {
    if (!swings.current.length) return;
    settle();
    ScrollTrigger.refresh();
  }, [query, settle]);

  // Each card fades up the first time it comes into view (below desktop only
  // those there from the start: the rest swing in, above).
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const root = ref.current;
        const scroller = root?.closest("section");
        if (!root || !scroller) return;
        let cards = gsap.utils.toArray<HTMLElement>("[data-card-in]", root);
        // Sliding in, on a phone: what's in view is there already, the slide
        // is its entrance.
        if (arriving()) return;
        if (!isDesktop()) {
          const foot = scroller.getBoundingClientRect().bottom;
          cards = cards.filter((c) => c.getBoundingClientRect().top < foot);
        }
        gsap.set(cards, { autoAlpha: 0, y: 60 });
        ScrollTrigger.batch(cards, {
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
              // (measured while they were lower down)
              onComplete: () => void ScrollTrigger.refresh(true), // (once scrolling rests)
            }),
        });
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
      {/* Close, back to Work. Desktop only: phones and tablets have the Work
          tab */}
      <CornerCard side="right">
        <Link
          href="/"
          aria-label="Close all projects"
          onClick={(e) => {
            play("close");
            leave(e, "/");
          }}
          className={cornerCard}
        >
          <CornerIcon name="close" />
        </Link>
      </CornerCard>

      {/* Below lg the cards run to the panel's sides and top, as wide as
          the header, and, at every width, end clear of the search */}
      <div className="flex flex-1 items-start gap-1 pb-[calc(max(44px,var(--u)*50)+var(--u)*32)] max-lg:content-start max-lg:pb-18 max-lg:grid max-lg:grid-cols-1 max-lg:gap-1.5 sm:max-lg:grid-cols-2">
        {columns.map((col, c) => (
          <ul
            key={c}
            className="flex min-w-0 flex-1 flex-col gap-1 max-lg:contents"
          >
            {col.map(({ p, i, n }, k) => {
              const h = HEIGHTS[c][k % HEIGHTS[c].length];
              return (
                <li
                  key={n}
                  data-card-in
                  hidden={!found[i]}
                  style={{ order: n }}
                >
                  <Link
                    href={`/${slugOf(p)}`}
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
                    // (its own layer on phones: swinging in, it's only moved)
                    className="group flex flex-col outline-none max-lg:[will-change:transform,opacity] lg:h-[calc(var(--u)*var(--h))]"
                    style={{ "--h": h } as React.CSSProperties}
                  >
                    <span
                      data-cover={i}
                      className="relative block min-h-0 flex-1 max-lg:aspect-[4/3] max-lg:flex-none overflow-clip rounded-card bg-white [corner-shape:squircle]"
                      style={{ backgroundColor: p.flat }}
                    >
                      <Image
                        src={p.cover.desktop}
                        alt=""
                        fill
                        decoding="sync" // no blank flash when it's drawn again (iOS)
                        sizes="(min-width: 1024px) and (orientation: landscape) 25vw, (min-width: 640px) 50vw, 100vw"
                        style={coverFit(p)}
                        className="transition-transform duration-700 ease-out group-hover:scale-[1.03] group-focus-visible:scale-[1.03]"
                      />
                      {p.cover.video && (
                        <CardVideo
                          src={p.cover.video}
                          paused={detail !== null}
                        />
                      )}
                    </span>
                    {/* The line: folded away at rest, opens on hover */}
                    <span className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:grid-rows-[1fr] group-focus-visible:grid-rows-[1fr] [@media(hover:none)]:grid-rows-[1fr]">
                      <span className="min-h-0 overflow-hidden">
                        <span className="flex items-center gap-2 pt-2 pb-[calc(var(--u)*16)] max-lg:pb-2 sm:max-lg:px-2 font-ui text-[max(12px,calc(var(--u)*14))] sm:max-lg:text-[clamp(14px,1.75vw,18px)] leading-[1.3] whitespace-nowrap text-ink opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-hover:delay-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100">
                          <span className="flex min-w-0 flex-1 items-center gap-1">
                            <span className="max-w-full truncate font-medium max-lg:shrink-0">
                              {p.name}
                            </span>
                            <span className="max-w-full truncate opacity-40 max-lg:text-black max-lg:opacity-50">
                              {kindOf(p)}
                            </span>
                          </span>
                          <span className="max-lg:text-black">{p.year}</span>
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
      {count === 0 && (
        <p className="absolute inset-x-6 top-[30%] m-0 text-center font-ui text-[14px] leading-[1.3] text-black/50">
          No projects for “{query.trim()}”
        </p>
      )}
      <WorkSearch
        value={query}
        onChange={search}
        found={count}
        still={detail !== null}
      />
      {detail !== null &&
        panel &&
        createPortal(
          <WorkDetail index={detail} onClose={close} onNext={goOn} />,
          panel,
        )}
    </div>
  );
}
