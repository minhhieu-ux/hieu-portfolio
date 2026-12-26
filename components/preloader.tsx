"use client";

import { useRef, useState } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { markLoaded } from "@/lib/preload";

const MIN_TIME = 1.4; // s: the count never runs faster than this
const GIVE_UP = 8; // s: past this, count on to 100 whatever is still loading

// The first screen: "00%" to "100%" (Instrument Sans Regular 13, as the
// clock), in the middle of a plain cover. The count follows what's really
// loaded (the page, its fonts and pictures) but never faster than
// MIN_TIME. At 100% the figure slides up out of sight, the cover lifts
// away like a curtain, and the page's entrances start (lib/preload.ts).
// Only with JS (without it the cover is never shown), and only on the first
// load of a visit or a reload: never when moving between pages, even if the
// browser loads the next one anew (.seen, set in app/layout.tsx).
export function Preloader() {
  const ref = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useGSAP(
    () => {
      const cover = ref.current;
      const figure = cover?.querySelector<HTMLElement>("[data-figure]");
      if (!cover || !figure) return;
      const calm = !window.matchMedia(MOTION_OK).matches;
      if (document.documentElement.classList.contains("seen")) {
        markLoaded();
        setGone(true);
        return;
      }

      // How much is really in: the page itself, its fonts, its pictures.
      let real = 0.15;
      // (pictures put in on hydration don't hold the page's load event: the
      // ones meant to be there from the start are waited for by themselves)
      let late = 0;
      const onLoad = () => {
        const waits = [
          ...document.querySelectorAll<HTMLImageElement>(
            "[data-site-panel] img[loading=eager]",
          ),
        ].some((img) => !img.complete);
        if (waits) late = window.setTimeout(onLoad, 60);
        else real = 1;
      };
      if (document.readyState === "complete") onLoad();
      else window.addEventListener("load", onLoad, { once: true });
      document.fonts?.ready.then(() => (real = Math.max(real, 0.7)));
      const giveUp = gsap.delayedCall(GIVE_UP, () => (real = 1));

      const start = gsap.ticker.time;
      let shown = 0;
      let done = false;
      const write = (n: number) => {
        figure.textContent = `${String(n).padStart(2, "0")}%`;
      };
      const tick = () => {
        const t = Math.min(1, (gsap.ticker.time - start) / MIN_TIME);
        // (reduced motion: no count to watch, gone as soon as it's loaded)
        const cap = calm ? real : Math.min(real, 1 - (1 - t) * (1 - t)); // eases out
        shown = calm ? cap * 100 : shown + (cap * 100 - shown) * 0.14;
        if (cap >= 1 && shown > 99.5) shown = 100;
        write(Math.floor(shown));
        if (shown === 100 && !done) {
          done = true;
          gsap.ticker.remove(tick);
          leave();
        }
      };
      const leave = () => {
        try {
          sessionStorage.setItem("seen", "1");
        } catch {} // storage blocked: it just plays again
        if (calm) {
          markLoaded();
          setGone(true);
          return;
        }
        gsap
          .timeline({ onComplete: () => setGone(true) })
          .to(figure, {
            yPercent: -110,
            duration: 0.55,
            ease: "power3.in",
            delay: 0.15,
          })
          .to(cover, { yPercent: -100, duration: 1, ease: "power4.inOut" })
          // The page starts coming in as the curtain uncovers it.
          .call(markLoaded, [], "<0.35");
      };
      gsap.ticker.add(tick);
      return () => {
        gsap.ticker.remove(tick);
        giveUp.kill();
        window.clearTimeout(late);
        window.removeEventListener("load", onLoad);
      };
    },
    { scope: ref },
  );

  if (gone) return null;
  return (
    <div
      ref={ref}
      aria-hidden
      className="fixed inset-0 z-[200] hidden items-center justify-center bg-background in-[.js:not(.seen)]:flex"
    >
      <span className="block overflow-clip">
        <span
          data-figure
          className="block font-ui text-[max(12px,calc(var(--u)*13))] leading-[1.4] font-normal tracking-[0.01em] text-black tabular-nums"
        >
          00%
        </span>
      </span>
    </div>
  );
}
