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
import { coverFit, coverRatio, kindOf, projects, slugOf } from "@/lib/work";
import { arriving, useLeave } from "@/lib/leave";
import { buddy } from "@/lib/buddy";
import { driftBy, driftOf, slidOf } from "@/lib/drift";
import { grow, isWhole, ratioOf, type Box } from "@/lib/grow";
import { isDesktop } from "@/lib/screen";
import { useDesktop } from "@/lib/use-desktop";
import {
  studyAt,
  studyClosed,
  studyOpened,
  useStudyUrl,
} from "@/lib/study-url";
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
// cover opens out, from where it is, over the whole panel (below desktop: across it, uncropped, the cards fading out behind it) and becomes the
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
const PEEK = 130; // px of a card in view, below desktop, before it lifts: clear of the search and its fade, so the lift is seen
const OPEN_TIME = 0.9; // s, as Work's
// Going home on phones and tablets: off at once under the finger, then slower
const HOME = { duration: 0.6, ease: "power3.out" };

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

// The next frame: once the page has moved, its parallax is worked out there
// (where a script does it, in that frame: the one after).
const frame = async () => {
  const next = () => new Promise((r) => requestAnimationFrame(r));
  await next();
  if (!CSS.supports("animation-timeline: view()")) await next();
};

// A card's cover, as it stands over the panel: its corner, and how far its
// picture has slid.
type Card = Box & { r: number; zoom: number; drift: number };
const cardOf = (cover: HTMLElement, host: HTMLElement): Card => {
  const r = cover.getBoundingClientRect();
  const h = host.getBoundingClientRect();
  return {
    x: r.left - h.left,
    y: r.top - h.top,
    w: r.width,
    h: r.height,
    r: parseFloat(getComputedStyle(cover).borderTopLeftRadius) || 0,
    ...driftOf(cover),
  };
};

// The open cover's size, as in the study: the whole panel on desktop, below
// it across the panel, uncropped.
const ratioAt = (i: number) => coverRatio(projects[i % projects.length]);
const opened = (host: HTMLElement, i: number) => ({
  w: host.clientWidth,
  h: isDesktop() ? host.clientHeight : host.clientWidth / ratioAt(i),
});

// A card's lift, while it runs (a CSS transition: [data-tilt], globals.css).
const lifting = (li: HTMLElement) =>
  (li.firstElementChild?.getAnimations() ?? []).filter(
    (a) => a instanceof CSSTransition && a.transitionProperty === "transform",
  );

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
  // The open project's cover, across the panel, under its study for as long as
  // that's open: the study fades in over it (its own, larger picture may
  // still be loading), and the cards never show through.
  const under = useRef<HTMLElement | null>(null);
  const lay = (el: HTMLElement | null) => {
    if (under.current !== el) under.current?.remove();
    under.current = el;
  };
  // That cover may be shorter than the panel: this, the panel's grey, hides
  // the cards round and under it.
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
  // While a cover is on its way out: turns it back.
  const turnBack = useRef<(() => void) | null>(null);
  const visit = useRef(0);
  // The card it closed on: keys carry on from there, not from nowhere.
  const landed = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (detail !== null) return;
    if (document.activeElement === document.body)
      landed.current?.focus({ preventScroll: true });
    landed.current = null;
  }, [detail]);
  const scroller = () => ref.current?.closest("section") ?? null;
  // Phones and tablets: what's in view lies straight, at once (a card lifts
  // into place as it comes up: below).
  const settle = useCallback(() => {
    const list = ref.current?.closest("section");
    const foot = list?.getBoundingClientRect().bottom ?? 0;
    const cards =
      ref.current?.querySelectorAll<HTMLElement>("[data-card-in]") ?? [];
    for (const li of cards)
      if (li.offsetParent && li.getBoundingClientRect().top < foot - PEEK) {
        delete li.dataset.tilt;
        lifting(li).forEach((a) => a.finish());
      }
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
    // (its picture as far along as the card's, no longer tied to the scroll)
    const inner = copy.querySelector<HTMLElement>(".drift");
    if (inner) {
      inner.style.animation = "none";
      inner.style.transform = `translate3d(0, ${driftOf(cover).drift}px, 0)`;
    }
    if (img) {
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
    i: number,
    card: Card,
    out: boolean,
    way: { duration: number; ease: string },
    end: () => void,
    // where the open cover stands, and its picture in it (the study may be
    // scrolled)
    top = 0,
    slid = 0,
  ) => {
    const full = opened(host, i);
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
    const inner = copy.querySelector<HTMLElement>(".drift");
    if (inner) inner.style.willChange = "transform";
    if (img) {
      img.style.transition = "none"; // (the card's hover zoom eases its own)
    }
    const at = { p: out ? 0 : 1 };
    const place = () => {
      const { p } = at;
      const { sx, sy } = grow(
        copy,
        inner,
        full,
        {
          x: card.x * (1 - p),
          y: card.y * (1 - p) + top * p,
          w: card.w + (full.w - card.w) * p,
          h: card.h + (full.h - card.h) * p,
        },
        ratio,
        card.zoom + (1 - card.zoom) * p,
        isWhole(img),
        card.drift * (1 - p) + slid * p,
      );
      const r = card.r + (r1 - card.r) * p;
      copy.style.borderRadius = `${(r / sx).toFixed(2)}px / ${(r / sy).toFixed(2)}px`;
    };
    place();
    return gsap.to(at, {
      p: out ? 1 : 0,
      duration: MOTION() ? way.duration : 0,
      ease: way.ease,
      onUpdate: place,
      // (with reduced motion this is at once, before `glide` returns)
      onComplete: end,
    });
  };

  // Lays a copy where the study's own cover is (`top`: the study may be
  // scrolled). Written straight to its style: GSAP would mix the ratio with
  // the card's own ("4 / 3") into another, as tall as the whole panel.
  const lie = (
    copy: HTMLElement,
    host: HTMLElement,
    i: number,
    top = 0,
    slid = 0,
  ) => {
    const inner = copy.querySelector<HTMLElement>(".drift");
    // (whole, no larger than its frame, unless it has just grown to it)
    if (inner) {
      if (!inner.style.width) inner.style.inset = "0";
      inner.style.transform = `translate3d(0, ${slid}px, 0)`;
    }
    Object.assign(copy.style, {
      left: "0",
      top: "0",
      width: "100%",
      height: isDesktop() ? "100%" : "auto",
      aspectRatio: isDesktop() ? "auto" : String(ratioAt(i)),
      borderRadius: `${corner(host)}px`,
      transform: `translate3d(0, ${top}px, 0)`,
    });
  };

  // "Next project": its cover goes under the study in place of this one's.
  const goOn = (i: number) => {
    if (busy.current) return; // on its way home already
    const cover = ref.current?.querySelector<HTMLElement>(
      `[data-cover="${i % projects.length}"]`,
    );
    if (cover && panel) {
      fetchLarge(cover);
      const copy = fly(cover, panel);
      lie(copy, panel, i);
      void painted(copy).then(() => {
        // (closed meanwhile)
        if (!under.current || busy.current) return copy.remove();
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
    if (ref.current) ref.current.dataset.away = ""; // the search and Close step aside
    // The address from the start: back, already now, is back to the list.
    studyOpened(i);
    const now = visit.current;
    let off = false; // back was pressed before the cover had set out
    const drop = () => {
      delete ref.current?.dataset.away;
      turnBack.current = null;
      lay(null);
      veil.current?.remove();
      veil.current = null;
      cover.style.visibility = "";
      sc.style.overflowY = "";
      workOpen.aside(false);
      busy.current = false;
      studyClosed();
    };
    turnBack.current = () => void (off = true);
    // Still lifting: it gets there first.
    const li = cover.closest<HTMLElement>("[data-card-in]");
    if (li) {
      delete li.dataset.tilt;
      const lifts = lifting(li);
      if (lifts.length) {
        lifts.forEach((a) => a.updatePlaybackRate(6));
        await Promise.all(lifts.map((a) => a.finished.catch(() => {})));
        if (now !== visit.current) return; // left the page meanwhile
        if (off) return drop();
      }
    }
    const copy = fly(cover, host);
    lay(copy);
    await painted(copy);
    if (under.current !== copy) return; // left the page meanwhile
    if (off) return drop();
    // The card's video, stopped where it was, melts into the cover
    gsap.to(copy.querySelectorAll("[data-loop]"), {
      autoAlpha: 0,
      duration: MOTION() ? 0.35 : 0,
      ease: "none",
    });
    cover.style.visibility = "hidden";
    const card = cardOf(cover, host);
    const el = cloak(host);
    el.style.zIndex = "8"; // under the cover
    const dim = gsap.to(el, {
      opacity: 1,
      duration: MOTION() ? OPEN_TIME * 0.5 : 0,
      ease: "power1.inOut",
    });
    const way = { duration: OPEN_TIME, ease: "expo.inOut" };
    const out = glide(copy, host, i, card, true, way, () => {
      if (under.current !== copy) return; // left the page meanwhile
      turnBack.current = null;
      // Keeps to the panel if it resizes.
      lie(copy, host, i);
      setPanel(host);
      setDetail(i);
      cover.style.visibility = "";
      busy.current = false;
    });
    // Back on the way: the same way home, from where it is.
    // (with reduced motion it's there already)
    if (busy.current)
      turnBack.current = () => {
        if (!out.time()) {
          out.kill();
          return drop(); // (not a frame yet)
        }
        turnBack.current = () => {}; // (once)
        play("close");
        workOpen.aside(false);
        dim.reverse();
        delete ref.current?.dataset.away;
        out.eventCallback("onReverseComplete", () => {
          if (now === visit.current) drop();
        });
        // (all but there, it would seem to hesitate)
        if (out.progress() > 0.85) out.progress(0.85);
        out.timeScale(1.5).reverse();
      };
  };

  // `still`: at once, the browser having moved the page itself.
  const close = useCallback(
    async (still = false) => {
      if (turnBack.current) return turnBack.current();
      const host = panel;
      const sc = scroller();
      const root = ref.current;
      if (!host || !sc || !root || busy.current || detail === null) return;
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
      // (a sliver doesn't count: on phones it hasn't lifted yet)
      const inView = (r: DOMRect) =>
        r.bottom > h.top + PEEK && r.top < h.bottom - PEEK;
      const cover =
        covers.find((c) => inView(c.getBoundingClientRect())) ?? covers[0];
      if (!cover) return;
      busy.current = true;
      const r0 = cover.getBoundingClientRect();
      if (!inView(r0))
        sc.scrollTo({
          top: sc.scrollTop + r0.top - h.top - (h.height - r0.height) / 2,
          behavior: "instant",
        });
      settle();
      // All there to land on, even if it had yet to fade in.
      gsap.set(cover.closest("[data-card-in]"), {
        autoAlpha: 1,
        y: 0,
        overwrite: true,
      });
      const now = visit.current;
      if (!still) {
        await frame();
        if (now !== visit.current) return; // left the page meanwhile
      }
      // A mouse resting on it would open its line, and shrink its cover, under
      // the one flying home: not until that's landed.
      root.style.pointerEvents = "none";
      const study = host.querySelector<HTMLElement>("[role=dialog]");
      const done = () => {
        delete root.dataset.away;
        cover.style.visibility = "";
        veil.current?.remove();
        veil.current = null;
        sc.style.overflowY = "";
        root.style.pointerEvents = "";
        landed.current = cover.closest("a");
        setDetail(null);
        busy.current = false;
        studyClosed();
      };
      if (still) {
        lay(null);
        workOpen.aside(false);
        workOpen.foot(false);
        return done();
      }
      // The grey comes up over the study's text and pictures (at once on
      // desktop, where the cover always flies home, from the panel's top), then
      // lifts off the cards. Below desktop the cover goes home from where it
      // stands, at once, over that grey; scrolled out of view, there's nothing
      // to fly: only the grey.
      if (study) study.style.overflowY = "hidden"; // no coasting on meanwhile
      const place = () => (isDesktop() ? 0 : -(study?.scrollTop ?? 0));
      const own = study?.querySelector<HTMLElement>("[data-study-cover]");
      let top = place();
      const flies = top > -opened(host, at).h;
      const copy = flies ? fly(cover, host) : null;
      home.current = copy;
      const card = cardOf(cover, host);
      if (copy) {
        lie(copy, host, at, top, isDesktop() ? 0 : slidOf(own));
        copy.style.zIndex = "11"; // over the study, which steps aside
        await painted(copy);
        if (now !== visit.current) return; // left the page meanwhile
        top = place(); // (it may have coasted on a little)
        lie(copy, host, at, top, isDesktop() ? 0 : slidOf(own));
      }
      const old = veil.current; // (still hides the cards until the new one has)
      const grey = cloak(host);
      grey.style.zIndex = "10"; // over the study (it comes after it)
      play("close");
      workOpen.aside(false);
      workOpen.foot(false);
      const lift = () => {
        old?.remove();
        if (now !== visit.current) return;
        lay(null);
        delete root.dataset.away;
        if (study) {
          gsap.killTweensOf(study);
          study.style.visibility = "hidden";
        }
        gsap.to(grey, {
          opacity: 0,
          duration: MOTION() ? (isDesktop() ? 0.45 : 0.35) : 0,
          ease: "power1.inOut",
          onComplete: copy ? undefined : done,
        });
      };
      if (isDesktop()) {
        grey.style.opacity = "1";
        lift();
      } else
        gsap.to(grey, {
          opacity: 1,
          duration: MOTION() ? 0.12 : 0,
          ease: "none",
          onComplete: lift,
        });
      if (!copy) return;
      // (the study's own, still there under the grey, would show twice)
      const slid = isDesktop() ? 0 : slidOf(own);
      if (own) own.style.visibility = "hidden";
      cover.style.visibility = "hidden";
      glide(
        copy,
        host,
        at,
        card,
        false,
        isDesktop() ? { duration: OPEN_TIME * 0.85, ease: "expo.inOut" } : HOME,
        () => {
          copy.remove();
          home.current = null;
          if (now === visit.current) done();
        },
        top,
        slid,
      );
    },
    [detail, panel, settle],
  );

  // The sidebar's Work item and Esc close it; leaving the page, it's gone.
  useEffect(() => {
    if (detail !== null) workOpen.set(detail);
    const off = workOpen.onClose(() => void close());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      off();
      window.removeEventListener("keydown", onKey);
    };
  }, [detail, close]);
  useEffect(() => {
    const sc = ref.current?.closest("section");
    const visits = visit;
    return () => {
      if (sc) sc.style.overflowY = ""; // (Work's reel may take it over)
      under.current?.remove();
      under.current = null;
      veil.current?.remove();
      veil.current = null;
      home.current?.remove();
      home.current = null;
      turnBack.current = null;
      visits.current++;
      workOpen.set(null);
      workOpen.aside(false);
      workOpen.foot(false);
    };
  }, []);

  // Back from another page (the router keeps this one as it was): always the
  // list, from its top, never the study that was open or half open.
  useLayoutEffect(() => {
    const root = ref.current;
    const sc = root?.closest("section");
    if (!root || !sc) return;
    setDetail(null);
    busy.current = false;
    sc.style.overflowY = "";
    root.style.pointerEvents = "";
    delete root.dataset.away;
    sc.scrollTop = 0;
    root
      .querySelectorAll<HTMLElement>("[data-cover]")
      .forEach((c) => (c.style.visibility = ""));
  }, []);

  // A project's own address (/infilogis): its card in the middle, and it
  // opens. So does the browser's forward button.
  const bring = async (i: number) => {
    const cover = ref.current?.querySelector<HTMLElement>(
      `[data-cover="${i}"]`,
    );
    if (!cover) return;
    cover.scrollIntoView({ block: "center", behavior: "instant" });
    const now = visit.current;
    await frame();
    if (now === visit.current) void openAt(i, cover);
  };
  const openAsked = useEffectEvent(bring);
  useStudyUrl(detail, base, {
    open: (i) => (detail === null ? void bring(i) : goOn(i)),
    close: (still) => void close(still),
  });
  useEffect(() => {
    const i = studyAt();
    // (on a desktop this list only stands in for Work until it's ready)
    if (i < 0 || (base === "/" && isDesktop())) return;
    const wait = gsap.delayedCall(MOTION() ? 0.3 : 0, () => void openAsked(i));
    return () => void wait.kill();
  }, [base]);

  // The covers' parallax on phones and tablets, where the browser can't do it
  // alone.
  useEffect(() => driftBy(ref.current?.closest("section")), [desktop, query]);

  // Phones and tablets: below the foot a card waits aslant, its left corner in
  // place, its right side a little low; as it comes up it lifts straight, by
  // itself, wherever the scroll stops. Every time: off the foot again, it's
  // set back. What's in view from the start is straight already. Nothing runs
  // with the scroll: the browser says when a card comes in, and turns it by
  // itself ([data-tilt], globals.css), off the page's own thread.
  useEffect(() => {
    const root = ref.current?.closest("section");
    const list = ref.current;
    if (!root || !list || desktop) return;
    const cards = [...list.querySelectorAll<HTMLElement>("[data-card-in]")];
    const comes = new IntersectionObserver(
      (es) => {
        for (const e of es)
          if (e.isIntersecting) delete (e.target as HTMLElement).dataset.tilt;
      },
      { root, rootMargin: `0px 0px -${PEEK}px 0px` },
    );
    const goes = new IntersectionObserver(
      (es) => {
        for (const e of es)
          if (
            !e.isIntersecting &&
            !("rise" in (e.target as HTMLElement).dataset) &&
            e.rootBounds &&
            e.boundingClientRect.height &&
            e.boundingClientRect.top >= e.rootBounds.bottom
          )
            (e.target as HTMLElement).dataset.tilt = "";
      },
      { root },
    );
    // Its picture fetched and unpacked a screen or two ahead: done as it
    // comes in, that holds the scroll up.
    const nears = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (!e.isIntersecting) continue;
          nears.unobserve(e.target);
          const img = e.target.querySelector("img");
          if (!img) continue;
          img.loading = "eager";
          img.decode().catch(() => {});
        }
      },
      { root, rootMargin: "0px 0px 200% 0px" },
    );
    for (const li of cards) for (const o of [comes, goes, nears]) o.observe(li);
    return () => {
      for (const o of [comes, goes, nears]) o.disconnect();
      for (const li of cards) delete li.dataset.tilt;
    };
  }, [desktop]);
  // A search moves the cards: what it brings into view is straight.
  useEffect(() => {
    if (!desktop) settle();
  }, [query, desktop, settle]);

  // Each card fades up the first time it comes into view (below desktop only
  // those there from the start: the rest lift, above).
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const root = ref.current;
        const scroller = root?.closest("section");
        if (!root || !scroller) return;
        const all = gsap.utils.toArray<HTMLElement>("[data-card-in]", root);
        let cards = all;
        // Sliding in, on a phone: what's in view is there already, the slide
        // is its entrance.
        if (arriving()) return;
        const inView = () => {
          const foot = scroller.getBoundingClientRect().bottom;
          return all.filter((c) => c.getBoundingClientRect().top < foot);
        };
        if (!isDesktop()) cards = inView();
        // The first load, on a phone or tablet (components/mobile-buddy.tsx): they
        // wait, then come up from under the foot, the first one ahead, and
        // push what's there out.
        if (buddy.phase() === "wait") {
          root.dataset.away = ""; // (the search too)
          gsap.set(all, { autoAlpha: 0 });
          const off = buddy.cards((top, end) => {
            // (the phone may have been turned meanwhile)
            cards = inView();
            // (a row at a time: on tablets two side by side)
            const tops = cards.map((c) => Math.round(c.offsetTop));
            const rows = [...new Set(tops)].sort((a, b) => a - b);
            const front = cards[tops.indexOf(rows[0])];
            const h = scroller.clientHeight;
            const above = scroller.getBoundingClientRect().top;
            // (once the count at the foot is gone)
            gsap.delayedCall(0.2, () => delete root.dataset.away);
            for (const c of cards) c.dataset.rise = "";
            gsap.set(all, { autoAlpha: 1 });
            gsap.set(cards, { y: h });
            const tl = gsap.timeline({
              onUpdate: () => top(above + Number(gsap.getProperty(front, "y"))),
              onComplete: () => {
                for (const c of cards) delete c.dataset.rise;
                gsap.set(cards, { clearProps: "transform" });
                end();
              },
            });
            cards.forEach((c, i) =>
              tl.to(
                c,
                { y: 0, duration: 1.15, ease: "power2.inOut" },
                rows.indexOf(tops[i]) * 0.07,
              ),
            );
          });
          return () => {
            off();
            delete root.dataset.away;
            for (const c of cards) delete c.dataset.rise;
            gsap.killTweensOf(all);
            gsap.set(all, { clearProps: "opacity,visibility,transform" });
          };
        }
        // (see-through, not hidden: the Tab key finds them all)
        gsap.set(cards, { opacity: 0, y: 60 });
        ScrollTrigger.batch(cards, {
          scroller,
          start: "top 95%",
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              opacity: 1,
              y: 0,
              duration: 0.9,
              ease: "power3.out",
              stagger: 0.08,
              overwrite: true,
              // (measured while they were lower down)
              onComplete: () => void ScrollTrigger.refresh(true), // (once scrolling rests)
            }),
        });
        // Left for another page, which keeps this one for its return: the
        // cards are simply there again. (Undoing the fade alone would put
        // back where it began: hidden, for good, as sliding in skips this.)
        return () => {
          gsap.killTweensOf(cards);
          gsap.set(cards, { clearProps: "opacity,visibility,transform" });
        };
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
                      // (a finger only scrolling past fetches nothing)
                      if (e.pointerType !== "mouse") return;
                      const cover =
                        e.currentTarget.querySelector<HTMLElement>(
                          "[data-cover]",
                        );
                      if (cover) fetchLarge(cover);
                    }}
                    // (its own layer on phones: lifting, it's only turned)
                    className="group flex flex-col outline-none max-lg:will-change-transform lg:h-[calc(var(--u)*var(--h))]"
                    style={{ "--h": h } as React.CSSProperties}
                  >
                    <span
                      data-cover={i}
                      className="relative block min-h-0 flex-1 max-lg:aspect-[4/3] max-lg:flex-none overflow-clip rounded-card bg-white [corner-shape:squircle]"
                      style={{ backgroundColor: p.flat }}
                    >
                      <span
                        className={`drift block ${p.flat ? "drift-whole" : ""}`}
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
          <WorkDetail
            index={detail}
            onClose={() => void close()}
            onNext={goOn}
          />,
          panel,
        )}
    </div>
  );
}
