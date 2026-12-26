"use client";

import localFont from "next/font/local";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { useNear } from "@/components/use-near";

// Vietson Logistics' footer, as on the real website
// (vietson-logistics.webflow.io), with everything that moves on it:
// - photos drop behind the mouse over the call to action, and shrink away;
// - the big name runs by, and lights up blue in a circle round the mouse;
// - the button's label rolls over, the links draw their line.
// Touch screens have no mouse: the photos follow a slow loop of their own.
//
// Sizes and timings are the website's at 1600 px wide, times --e: the card is
// one 16:10 picture of it, scaled as a whole on every screen.

// Inter (SIL Open Font License — free to embed), only loaded with this card.
// Two files (latin, Vietnamese letters), so no made-up fallback in between.
const inter = localFont({
  src: "../app/fonts/Inter-latin.woff2",
  weight: "400 500",
  preload: false,
  adjustFontFallback: false,
});
const interVi = localFont({
  src: "../app/fonts/Inter-vietnamese.woff2",
  weight: "400 500",
  preload: false,
  adjustFontFallback: false,
});
const FONT = `${inter.style.fontFamily}, ${interVi.style.fontFamily}, Arial, sans-serif`;

const DIR = "/images/work/vietson-logistics/footer";
const SITE = "https://vietson-logistics.webflow.io/";
const PHOTOS = Array.from({ length: 12 }, (_, i) =>
  String(i + 1).padStart(2, "0"),
);
const PHOTO = 193; // px across
const EVERY = 80; // px of mouse between two photos
const IDLE = 600; // ms between two when the mouse rests
const NAME = "Viet Son Logistics";

const TEXT = "text-[calc(var(--e)*14)] leading-[1.4]";
const LABEL = `${TEXT} text-[#687d8d]`;
const LINE =
  "relative transition-colors before:absolute before:inset-x-0 before:-bottom-px before:h-px before:origin-right before:scale-x-0 before:bg-current before:transition-transform before:duration-500 before:ease-[cubic-bezier(0.59,0.23,0.22,0.96)] hover:before:origin-left hover:before:scale-x-100";
const ROLL =
  "block transition-[translate,opacity] duration-[650ms] ease-[cubic-bezier(.6,0,.3,1)]";

export function VietsonFooter() {
  const stage = useRef<HTMLDivElement>(null);
  const cta = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLDivElement>(null);
  const { near, seen } = useNear(stage);

  // The photos
  useEffect(() => {
    const el = cta.current;
    if (!el || !near || !seen || !window.matchMedia(MOTION_OK).matches) return;
    const photos = gsap.utils.toArray<HTMLElement>("[data-photo]", el);
    const alone = window.matchMedia("(hover: none)").matches;
    const mouse = { x: 0, y: 0 };
    const late = { x: 0, y: 0 }; // trails the mouse
    const last = { x: 0, y: 0, t: 0 }; // where, and when, the last one dropped
    let over = false;
    let n = -1;
    let z = 1;
    const place = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      mouse.x = e.clientX - box.left;
      mouse.y = e.clientY - box.top;
    };
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      place(e);
      Object.assign(late, mouse);
      Object.assign(last, mouse, { t: performance.now() });
      over = true;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (over) place(e);
      else onEnter(e); // (scrolled in under a still mouse)
    };
    const onLeave = () => {
      over = false;
    };
    const drop = () => {
      n = (n + 1) % photos.length;
      const p = photos[n];
      const half = p.offsetWidth / 2;
      gsap.killTweensOf(p);
      gsap
        .timeline()
        .fromTo(
          p,
          {
            opacity: 1,
            scale: 1,
            zIndex: ++z,
            x: late.x - half,
            y: late.y - half,
          },
          {
            duration: 0.8,
            scale: 0.8,
            ease: "expo.out",
            x: mouse.x - half,
            y: mouse.y - half,
          },
          0,
        )
        .to(
          p,
          { duration: 1.2, ease: "power3.out", opacity: 0, scale: 0 },
          0.4,
        );
    };
    const tick = (time: number) => {
      if (alone) {
        mouse.x = el.clientWidth * (0.5 + 0.34 * Math.cos(time * 1.1));
        mouse.y = el.clientHeight * (0.5 + 0.3 * Math.sin(time * 1.1));
      } else if (!over) return;
      late.x += (mouse.x - late.x) * 0.1;
      late.y += (mouse.y - late.y) * 0.1;
      const far =
        Math.hypot(mouse.x - last.x, mouse.y - last.y) >
        (EVERY * photos[0].offsetWidth) / PHOTO;
      const now = performance.now();
      if (!far && now - last.t < IDLE) return;
      drop();
      Object.assign(last, mouse, { t: now });
    };
    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    gsap.ticker.add(tick);
    return () => {
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      gsap.ticker.remove(tick);
      gsap.killTweensOf(photos);
      gsap.set(photos, { opacity: 0 });
    };
  }, [near, seen]);

  // The light on the name
  useEffect(() => {
    const el = name.current;
    const lit = el?.querySelector<HTMLElement>("[data-lit]");
    const dim = el?.querySelector<HTMLElement>("[data-dim]");
    if (!el || !lit || !dim || !seen) return;
    const to = { x: 0, y: 0 };
    const at = { x: 0, y: 0 };
    let over = false;
    const tick = () => {
      at.x += (to.x - at.x) * 0.08;
      at.y += (to.y - at.y) * 0.08;
      lit.style.setProperty("--x", `${at.x.toFixed(1)}px`);
      lit.style.setProperty("--y", `${at.y.toFixed(1)}px`);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const box = el.getBoundingClientRect();
      to.x = e.clientX - box.left;
      to.y = e.clientY - box.top;
      if (over) return;
      over = true;
      Object.assign(at, to);
      gsap.ticker.add(tick);
      gsap.to(lit, { opacity: 1, duration: 0.5, overwrite: true });
      gsap.to(dim, { opacity: 0.7, duration: 0.5, overwrite: true });
    };
    const onLeave = () => {
      if (!over) return;
      over = false;
      gsap.ticker.remove(tick);
      gsap.to(lit, { opacity: 0, duration: 0.5, overwrite: true });
      gsap.to(dim, { opacity: 1, duration: 0.5, overwrite: true });
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      onLeave();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [seen]);

  const run = (
    <div
      className="flex w-max motion-safe:animate-[run-by_54s_linear_infinite]"
      style={{ animationPlayState: seen ? "running" : "paused" }}
    >
      {[0, 1].map((k) => (
        <span
          key={k}
          className="h-[0.75em] overflow-clip pr-[0.156em] leading-[0.75] font-medium whitespace-nowrap uppercase"
        >
          {NAME}
        </span>
      ))}
    </div>
  );
  const arrow = (
    <svg viewBox="0 0 11 11" className="block size-full" aria-hidden>
      <path
        d="M1.5 9.5l8-8M3 1.5h6.5V8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
    </svg>
  );

  return (
    <div
      ref={stage}
      role="group"
      data-no-trail
      lang="vi"
      aria-label="Vietson Logistics' footer, interactive"
      className="@container-size absolute inset-0 overflow-clip bg-[#f7f7f7]"
      style={{ fontFamily: FONT }}
    >
      <div className="flex size-full flex-col text-[#001e34] [--e:calc(100cqw/1600)]">
        <div
          ref={cta}
          className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-clip"
        >
          {near &&
            PHOTOS.map((id) => (
              <div
                key={id}
                data-photo
                className="pointer-events-none absolute top-0 left-0 size-[calc(var(--e)*193)] overflow-clip rounded-[calc(var(--e)*4)] opacity-0 will-change-transform"
              >
                <Image
                  src={`${DIR}/${id}.webp`}
                  alt=""
                  fill
                  unoptimized
                  loading="eager"
                  draggable={false}
                />
              </div>
            ))}
          <p className="pointer-events-none relative z-[1000] m-0 max-w-[calc(var(--e)*900)] text-center text-[calc(var(--e)*64)] leading-[1.1] font-medium text-balance">
            Đừng để logistics làm chậm doanh nghiệp của bạn!
          </p>
          <a
            href={SITE}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative z-[1000] mt-[calc(var(--e)*48)] flex items-center gap-[calc(var(--e)*8)] rounded-full bg-[#006bb8] px-[calc(var(--e)*20)] py-[calc(var(--e)*18)] text-[calc(var(--e)*16)] leading-[1.3] font-medium text-white transition-colors duration-[450ms] hover:bg-white hover:text-[#006bb8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <span className="relative block overflow-clip">
              <span
                className={`${ROLL} group-hover:-translate-y-full group-hover:opacity-0`}
              >
                Liên hệ ngay
              </span>
              <span
                aria-hidden
                className={`${ROLL} absolute top-full left-0 whitespace-nowrap group-hover:-translate-y-full`}
              >
                Liên hệ ngay
              </span>
            </span>
            <span className="relative block size-[calc(var(--e)*10)] overflow-clip">
              <span
                className={`${ROLL} size-full group-hover:translate-x-full group-hover:-translate-y-full`}
              >
                {arrow}
              </span>
              <span
                className={`${ROLL} absolute top-full right-full size-full group-hover:translate-x-full group-hover:-translate-y-full`}
              >
                {arrow}
              </span>
            </span>
          </a>
        </div>

        <div className="relative bg-[#01182d] text-white/80">
          <div className="relative grid grid-cols-12 gap-x-[calc(var(--e)*16)] px-[calc(var(--e)*64)] py-[calc(var(--e)*48)] font-medium">
            <div className="col-span-3">
              <p className={`${LABEL} m-0 font-normal`}>Địa chỉ</p>
              <p
                className={`${TEXT} mt-[calc(var(--e)*4)] mb-0 transition-colors duration-[450ms] hover:text-[#006bb8]`}
              >
                21 Đường Nguyễn Hữu Cảnh,
                <br />
                Thạnh Mỹ Tây, TP Hồ Chí Minh
              </p>
            </div>
            <div className="col-span-2">
              <p className={`${LABEL} m-0 font-normal`}>Số điện thoại</p>
              <p
                className={`${TEXT} mt-[calc(var(--e)*4)] mb-0 transition-colors duration-[450ms] hover:text-[#006bb8]`}
              >
                1900-88-88
              </p>
            </div>
            <div className="col-span-3">
              <p className={`${LABEL} m-0 font-normal`}>Email</p>
              <p
                className={`${TEXT} mt-[calc(var(--e)*4)] mb-0 transition-colors duration-[450ms] hover:text-[#006bb8]`}
              >
                info@vietsonlogistics.com
              </p>
            </div>
            <Image
              src={`${DIR}/logo.svg`}
              alt="Vietson Logistics"
              width={170}
              height={56}
              unoptimized
              draggable={false}
              className="col-span-4 w-[calc(var(--e)*170)] justify-self-end"
            />
          </div>

          <div
            ref={name}
            aria-hidden
            className="grid overflow-clip border-y border-white/10 text-[calc(var(--e)*320)] select-none"
          >
            <div data-dim className="col-start-1 row-start-1 text-[#01203b]">
              {run}
            </div>
            <div
              data-lit
              className="col-start-1 row-start-1 text-[#006bb8] opacity-0"
              style={{
                maskImage:
                  "radial-gradient(circle calc(var(--e) * 300) at var(--x, -999px) var(--y, -999px), #000 23.3%, transparent 100%)",
              }}
            >
              {run}
            </div>
          </div>

          <div
            className={`${TEXT} grid grid-cols-12 gap-x-[calc(var(--e)*16)] px-[calc(var(--e)*64)] py-[calc(var(--e)*24)] font-medium`}
          >
            <span className="col-span-3">2026 © Vietson Logistics</span>
            <span className="col-span-2">
              <span className={LINE}>Điều khoản sử dụng</span>
            </span>
            <span className="col-span-3">
              <span className={LINE}>Chính sách bảo mật</span>
            </span>
            <span className="col-span-4 flex justify-end gap-[calc(var(--e)*24)]">
              <span className={LINE}>Facebook</span>/
              <span className={LINE}>Zalo</span>/
              <span className={LINE}>LinkedIn</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
