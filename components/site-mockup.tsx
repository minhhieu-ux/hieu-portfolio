"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { gsap, MOTION_OK } from "@/lib/gsap";
import type { Site, View } from "@/lib/sites";

// A website to click through, as a card of a case study: the real pages in
// a browser window or on a phone.
// - At rest the page drifts down by itself and lets the wheel and swipes
//   through, so the case study scrolls on over it. Click (tap) the page and
//   it's yours to scroll; leave it, press Esc or touch outside to let go.
// - A site that's online (site.live) is the real one, in a frame: it can't be
//   made to drift, so at rest it just plays its first screen. It starts about
//   when it's reached and is dropped when it's far off, so it never runs unseen.
// - The header's own links work, and so do the page names below, any time. On
//   a one-page site they go to its sections (site.jumps).
// Sizes are in cq units: the card scales as one piece. Its shape follows the
// panel: wide on desktop, portrait on phones (which start on mobile).

const DRIFT = 0.045; // of the window's width per second
const REST = 1600; // ms still before it drifts (again), and at the page's end

// The real site is laid out this wide, then scaled to the window.
const WEB = { d: 1440, m: 390 };
const WAIT = 3000; // ms at most behind the picture
const AHEAD = 1500; // ms after the project opens, once that's done moving

/** The website itself, over a picture of its first screen until it's loaded. */
function Web({
  site,
  view,
  on,
  live,
  frame,
}: {
  site: Site;
  view: View;
  on: boolean;
  live: boolean;
  frame: React.RefObject<HTMLIFrameElement | null>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<[w: number, h: number]>();
  const [ready, setReady] = useState(false);
  const page = site.pages[0];

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new ResizeObserver(() =>
      setSize([el.clientWidth, el.clientHeight]),
    );
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // "Loaded" waits for every last film and font: by then it has long been
  // worth looking at.
  useEffect(() => {
    if (!on) return;
    const t = window.setTimeout(() => setReady(true), WAIT);
    return () => window.clearTimeout(t);
  }, [on]);

  if (!on && ready) setReady(false); // dropped: the picture until it's back

  const scale = size ? size[0] / WEB[view] : 0;
  return (
    <div ref={box} className="absolute inset-0 overflow-clip">
      <Image
        src={`${site.base}/${page.id}-${view}-0.webp`}
        alt=""
        width={site.width[view]}
        height={page[view][0]}
        unoptimized
        loading="eager"
        className="block h-auto w-full"
      />
      {on && size && (
        <iframe
          ref={frame}
          src={site.live}
          title={`${site.name} website`}
          // No way out of the frame: its links can open tabs, not replace us
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="strict-origin-when-cross-origin"
          tabIndex={live ? 0 : -1}
          onLoad={() => setReady(true)}
          className={`absolute top-0 left-0 origin-top-left border-0 transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"} ${live ? "" : "pointer-events-none"}`}
          style={{
            width: WEB[view],
            height: size[1] / scale,
            transform: `scale(${scale})`,
          }}
        />
      )}
    </div>
  );
}

export function SiteMockup({ site }: { site: Site }) {
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const web = useRef<HTMLIFrameElement>(null);
  const [view, setView] = useState<View>("d");
  const [at, setAt] = useState(site.pages[0].id);
  const [near, setNear] = useState(false); // close enough to load the pages
  const [seen, setSeen] = useState(false); // on screen: it drifts
  const [up, setUp] = useState(false); // the real site is running
  const [live, setLive] = useState(false); // the visitor is scrolling it
  const [menu, setMenu] = useState(false); // the mobile menu is open
  const [part, setPart] = useState(site.jumps?.[0].id); // section in view
  const sent = useRef(false); // just sent to a section: the drift waits
  const page = site.pages.find((p) => p.id === at) ?? site.pages[0];
  const places = site.jumps ?? site.pages;
  const here = site.jumps ? part : at;

  // From the files' px to the window's.
  const scale = () => (scroller.current?.clientWidth ?? 0) / site.width[view];

  const go = (id: string) => {
    setMenu(false);
    const jump = site.jumps?.find((j) => j.id === id);
    if (jump) {
      sent.current = true;
      scroller.current?.scrollTo({
        top: jump[view] * scale(),
        behavior: "smooth",
      });
    } else if (id === at)
      scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
    else setAt(id);
  };

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const loads = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        if (el.clientHeight > el.clientWidth && !site.desktopOnly) setView("m");
        setNear(true);
        loads.disconnect();
      },
      { root: el.closest("[role=dialog]"), rootMargin: "100% 0px" },
    );
    // With a mouse it starts a little ahead; phones wait until it's seen,
    // and not just flicked past (a whole website starting up is felt).
    const ahead = window.matchMedia("(hover: hover)").matches;
    let dwell = 0;
    const shows = new IntersectionObserver(
      ([e]) => {
        window.clearTimeout(dwell);
        setSeen(e.isIntersecting);
        if (!e.isIntersecting) setLive(false);
        else if (ahead) setUp(true);
        else dwell = window.setTimeout(() => setUp(true), 500);
      },
      { threshold: 0.25 },
    );
    let soon = 0;
    const leaves = new IntersectionObserver(
      ([e]) => {
        window.clearTimeout(soon);
        if (!e.isIntersecting) setUp(false);
        else if (ahead) soon = window.setTimeout(() => setUp(true), AHEAD);
      },
      { root: el.closest("[role=dialog]"), rootMargin: "100% 0px" },
    );
    loads.observe(el);
    shows.observe(el);
    leaves.observe(el);
    return () => {
      loads.disconnect();
      shows.disconnect();
      leaves.disconnect();
      window.clearTimeout(soon);
      window.clearTimeout(dwell);
    };
  }, [site]);

  // A new page, or the other view: from its top.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTop = 0;
    if (window.matchMedia(MOTION_OK).matches)
      gsap.fromTo(
        el,
        { opacity: 0 },
        { opacity: 1, duration: 0.45, ease: "power1.out", overwrite: true },
      );
  }, [at, view]);

  useEffect(() => {
    const el = scroller.current;
    if (!el || !near || !seen || live || menu) return;
    if (!window.matchMedia(MOTION_OK).matches) return;
    let from = performance.now() + REST;
    let top = el.scrollTop;
    const drift = (_t: number, delta: number) => {
      const now = performance.now();
      if (sent.current) {
        sent.current = false;
        from = now + REST;
      }
      if (now < from) {
        top = el.scrollTop;
        return;
      }
      const end = el.scrollHeight - el.clientHeight;
      if (top >= end - 1) {
        // The end: back up to the top, and off again.
        el.scrollTo({ top: 0, behavior: "smooth" });
        top = 0;
        from = now + REST * 2;
        return;
      }
      top += (Math.min(delta, 50) / 1000) * el.clientWidth * DRIFT;
      el.scrollTop = top;
    };
    // Still while the case study scrolls: the two at once make a phone stutter.
    const study = el.closest("[role=dialog]");
    const hold = () => (from = Math.max(from, performance.now() + 400));
    study?.addEventListener("scroll", hold, { passive: true });
    gsap.ticker.add(drift);
    return () => {
      study?.removeEventListener("scroll", hold);
      gsap.ticker.remove(drift);
    };
  }, [at, view, near, seen, live, menu]);

  // Letting go: Esc (which doesn't close the case study then), or a press
  // anywhere outside the window.
  useEffect(() => {
    if (!live) return;
    const study = stage.current?.closest<HTMLElement>("[role=dialog]");
    const inside = scroller.current ?? web.current;
    inside?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      setLive(false);
    };
    const onDown = (e: PointerEvent) => {
      if (!frame.current?.contains(e.target as Node)) setLive(false);
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onDown, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onDown, true);
      // Keys go back to the case study's own scrolling
      if (document.activeElement === inside)
        study?.focus({ preventScroll: true });
    };
  }, [live]);

  const onScroll = () => {
    if (!site.jumps || !scroller.current) return;
    const { scrollTop, clientHeight } = scroller.current;
    const y = scrollTop + clientHeight / 3;
    setPart(site.jumps.findLast((j) => j[view] * scale() <= y)?.id);
  };

  const phone = view === "m";
  const rail = phone ? undefined : site.rail;
  const railWidth =
    rail && `${(rail.width / (site.width.d + rail.width)) * 100}%`;
  const w = site.width[view];
  const spot =
    "absolute inset-y-0 cursor-pointer outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";
  const pill =
    "cursor-pointer rounded-full whitespace-nowrap transition-colors duration-200 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

  // The site's header: its links, live
  const header = (
    <>
      {site.links[view].map(([id, left, width]) => (
        <button
          key={`${id}-${left}`}
          type="button"
          aria-label={places.find((p) => p.id === id)?.label}
          onClick={() => go(id)}
          className={spot}
          style={{ left: `${left}%`, width: `${width}%` }}
        />
      ))}
      {phone && site.menu && (
        <button
          type="button"
          aria-label="Menu"
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
          className={spot}
          style={{ left: `${site.menu[0]}%`, width: `${site.menu[1]}%` }}
        />
      )}
    </>
  );

  return (
    <div
      ref={stage}
      role="group"
      aria-label={`${site.name} website, interactive`}
      className="@container-size absolute inset-0 bg-cover bg-center"
      style={{ backgroundImage: near ? `url(${site.backdrop})` : undefined }}
    >
      <div className="absolute inset-0 flex flex-col items-center font-ui">
        <div className="flex min-h-0 w-full flex-1 items-center justify-center pt-[3cqh]">
          <div
            ref={frame}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") setLive(false);
            }}
            className={`relative flex flex-col overflow-clip bg-white shadow-[0_3cqmin_7cqmin_rgba(0,0,0,0.22)] transition-[width,height,border-radius] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
              phone
                ? "h-[min(82cqh,150cqw)] w-[calc(min(82cqh,150cqw)*0.482)] rounded-[calc(min(82cqh,150cqw)*0.06)] border-[calc(min(82cqh,150cqw)*0.011)] border-black"
                : "h-[min(82cqh,62cqw)] w-[min(92cqw,131cqh)] rounded-card border-0 border-black"
            }`}
          >
            {!phone && (
              <div className="flex h-[max(22px,calc(var(--u)*36))] shrink-0 items-center gap-[max(4px,calc(var(--u)*7))] border-b border-black/8 px-[max(10px,calc(var(--u)*16))]">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="size-[max(6px,calc(var(--u)*10))] rounded-full bg-black/12"
                  />
                ))}
                <span className="mx-auto truncate rounded-full bg-black/5 px-[max(12px,calc(var(--u)*24))] py-[max(2px,calc(var(--u)*4))] text-[max(9px,calc(var(--u)*12))] leading-[1.3] text-black/60">
                  {site.url}
                  {site.jumps || at === site.pages[0].id ? "" : `/${at}`}
                </span>
                <span className="w-[max(26px,calc(var(--u)*44))]" />
              </div>
            )}
            {near && (
              <>
                {!site.float && (
                  <div className="relative z-[2] shrink-0">
                    <Image
                      src={`${site.base}/${at}-${view}-bar.webp`}
                      alt=""
                      width={w}
                      height={site.bar[view]}
                      unoptimized
                      loading="eager"
                      className="block h-auto w-full"
                    />
                    {header}
                  </div>
                )}
                <div className="relative min-h-0 flex-1">
                  {site.live ? (
                    <Web
                      site={site}
                      view={view}
                      on={up}
                      live={live}
                      frame={web}
                    />
                  ) : (
                    <div
                      ref={scroller}
                      onScroll={onScroll}
                      tabIndex={live ? 0 : -1}
                      aria-label={`${page.label} page`}
                      style={{ right: railWidth }}
                      className={`absolute inset-0 overflow-x-hidden overscroll-contain outline-none [scrollbar-width:none] ${live ? "overflow-y-auto" : "overflow-y-hidden"}`}
                    >
                      {/* Over the page, above the press that starts it */}
                      {site.float && (
                        <div
                          className="absolute inset-x-0 top-0 z-[2]"
                          style={{ aspectRatio: `${w}/${site.bar[view]}` }}
                        >
                          {header}
                        </div>
                      )}
                      {page[view].map((h, i) => (
                        <Image
                          key={`${at}-${view}-${i}`}
                          src={`${site.base}/${at}-${view}-${i}.webp`}
                          alt=""
                          width={w}
                          height={h}
                          unoptimized
                          loading="eager" // lazy would leave them blank until scrolled to
                          decoding="async"
                          draggable={false}
                          className="block h-auto w-full"
                        />
                      ))}
                    </div>
                  )}
                  {rail && (
                    <div
                      aria-hidden
                      className="absolute inset-y-0 right-0 flex flex-col justify-between overflow-clip bg-white"
                      style={{ width: railWidth }}
                    >
                      {(["top", "bottom"] as const).map((end) => (
                        <Image
                          key={end}
                          src={`${site.base}/rail-${end}.webp`}
                          alt=""
                          width={rail.width}
                          height={rail[end]}
                          unoptimized
                          className="block h-auto w-full shrink-0"
                        />
                      ))}
                    </div>
                  )}
                  {/* At rest: one press makes the page yours */}
                  {!live && !menu && (
                    <button
                      type="button"
                      onClick={() => setLive(true)}
                      className="group/play absolute inset-0 flex cursor-pointer items-end justify-center pb-[4cqh] outline-none"
                    >
                      <span className="rounded-full bg-white px-[max(14px,calc(var(--u)*16))] py-[max(9px,calc(var(--u)*10))] text-[max(12px,calc(var(--u)*14))] leading-[1.2] font-medium tracking-[-0.01em] text-black shadow-[0_4px_24px_rgba(0,0,0,0.18)] transition-colors duration-200 group-hover/play:bg-black group-hover/play:text-white group-focus-visible/play:outline-2 group-focus-visible/play:outline-offset-2 group-focus-visible/play:outline-accent">
                        <span className="[@media(hover:none)]:hidden">
                          Click to explore
                        </span>
                        <span className="hidden [@media(hover:none)]:inline">
                          Tap to explore
                        </span>
                      </span>
                    </button>
                  )}
                  {phone && menu && (
                    <ul className="absolute inset-0 z-[3] flex flex-col bg-white px-[6%] pt-[3%]">
                      {places.map((p) => (
                        <li key={p.id} className="border-b border-black/8">
                          <button
                            type="button"
                            onClick={() => go(p.id)}
                            className="w-full cursor-pointer py-[max(9px,1.6cqh)] text-left text-[max(14px,2.1cqh)] leading-[1.2] font-medium"
                            style={{
                              color: p.id === here ? site.color : undefined,
                            }}
                          >
                            {p.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
        {/* The pages, and desktop / mobile */}
        <div className="flex w-full shrink-0 items-center justify-between gap-4 p-[max(12px,calc(var(--u)*16))] text-[max(12px,calc(var(--u)*14))] leading-[1.2] font-medium tracking-[-0.01em] text-white">
          <div className="flex min-w-0 touch-pan-x overflow-x-auto [scrollbar-width:none]">
            {/* The real site has its own menu */}
            {!site.live &&
              places.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-current={p.id === here ? "page" : undefined}
                  onClick={() => go(p.id)}
                  className={`${pill} px-[max(12px,calc(var(--u)*14))] py-[max(9px,calc(var(--u)*9))] ${p.id === here ? "bg-white text-black" : "hover:bg-white/15"}`}
                >
                  {p.label}
                </button>
              ))}
          </div>
          {!site.desktopOnly && (
            <div className="flex shrink-0 rounded-full bg-black/15 p-[max(2px,calc(var(--u)*3))]">
              {(["d", "m"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-label={v === "d" ? "Desktop" : "Mobile"}
                  aria-pressed={view === v}
                  onClick={() => {
                    setMenu(false);
                    setView(v);
                  }}
                  className={`${pill} grid h-[max(32px,calc(var(--u)*30))] w-[max(38px,calc(var(--u)*40))] place-items-center ${view === v ? "bg-white text-black" : "hover:bg-white/15"}`}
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
                    {v === "d" ? (
                      <path d="M2 3h12v8H2zM5.5 13.5h5" />
                    ) : (
                      <path d="M4.5 1.5h7v13h-7zM7.25 12.5h1.5" />
                    )}
                  </svg>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
