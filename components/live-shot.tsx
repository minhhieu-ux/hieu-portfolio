"use client";

import { gsap } from "@/lib/gsap";
import type { Fade, Motion } from "@/lib/shots";

// A live dashboard (see Motion in lib/shots.ts): over the still shot,
// figures count up and charts draw in, then it hands back to the shot's own
// pixels. Used by the Gallery showreel. Its box must be
// the shot's own (4:3), as a size container.

const COUNT_TIME = 1.5; // s
export const LIVE_TIME = 0.15 + Math.max(COUNT_TIME, 1.7) + 0.4; // s, all told

// "$10.256.00" at 40% → "$4.102.40": the figure's digits, counted, laid
// back into its own separators (leading groups appear as it grows).
function figure(text: string, p: number) {
  const m = text.match(/^(\D*)(\d[\d.,]*)(\D*)$/);
  if (!m) return text;
  const [, pre, body, post] = m;
  const cents = /[.,]\d\d$/.test(body) ? 3 : 1; // keep "0.00" shape
  const ds = String(Math.round(Number(body.replace(/\D/g, "")) * p)).padStart(
    cents,
    "0",
  );
  let out = "";
  let d = ds.length - 1;
  for (let i = body.length - 1; i >= 0 && d >= 0; i--)
    out = (/\d/.test(body[i]) ? ds[d--] : body[i]) + out;
  return pre + out + post;
}

// The live layer of a dashboard (see Motion in lib/shots.ts). Sized in
// container units of its face: 1 shot px = 1/12 cqw (shots are 1200 wide).
const px = (v: number) => `${v / 12}cqw`;
export function Live({ m, face }: { m: Motion; face: number }) {
  return (
    <span
      data-live={face}
      aria-hidden
      className="pointer-events-none absolute inset-0 block opacity-0"
    >
      {m.draws?.map(([x, y, w, hh]) => (
        <span
          key={`${x},${y}`}
          data-draw
          className="absolute block origin-right"
          style={{
            left: px(x),
            top: px(y),
            width: px(w),
            height: px(hh),
            background: m.bg,
          }}
        />
      ))}
      {m.counts.map((c) => (
        <span
          key={`${c.at[0]},${c.at[1]}`}
          // (contained: a counting figure never lays out the page)
          className={`absolute flex items-center leading-none [contain:strict] whitespace-nowrap tabular-nums ${c.mono ? "font-mono" : "font-[system-ui,-apple-system,'Segoe_UI',Inter,sans-serif]"}`}
          style={{
            left: px(c.at[0] - 3),
            top: px(c.at[1] - 3),
            width: px(c.at[2] + 8),
            height: px(c.at[3] + 6),
            paddingLeft: px(3),
            background: m.bg,
            color: m.ink,
            fontSize: px(c.size),
            fontWeight: c.weight ?? 600,
          }}
        >
          <span
            data-count={c.text}
            data-w={c.at[2]}
            data-dim={c.dim ?? 0}
            data-soft={m.soft ?? m.ink}
            className="inline-block origin-left"
          >
            {c.text}
          </span>
        </span>
      ))}
    </span>
  );
}

// A screen whose content fades (see Fade in lib/shots.ts): the empty screen,
// with every piece of the shot laid back over it in its place. It stays on:
// these pixels are sharper than the card's own, resized picture.
export function Fading({ f }: { f: Fade }) {
  const { width: W, height: H } = f.shot;
  const cq = (v: number) => `${((v / W) * 100).toFixed(4)}cqw`;
  return (
    <span
      data-live={0}
      aria-hidden
      className="pointer-events-none absolute inset-0 block bg-size-[100%_100%]"
      style={{ backgroundImage: `url(${f.empty.src})` }}
    >
      {f.pieces.map(([x, y, w, h]) => (
        <span
          key={`${x},${y}`}
          data-piece
          className="absolute block"
          style={{
            left: cq(x),
            top: cq(y),
            width: cq(w),
            height: cq(h),
            backgroundImage: `url(${f.shot.src})`,
            backgroundSize: `${cq(W)} ${cq(H)}`,
            backgroundPosition: `${cq(-x)} ${cq(-y)}`,
          }}
        />
      ))}
    </span>
  );
}

// The whole content fades out together, then comes back from the top down,
// each piece rising a little into place (the last, the menu, only fades: it
// reaches the edge of the screen).
function fadeTimeline(live: HTMLElement, pieces: HTMLElement[]) {
  const rise = live.offsetWidth * 0.014;
  const last = pieces.length - 1;
  return gsap
    .timeline()
    .fromTo(
      pieces,
      { opacity: 1, y: 0 },
      { opacity: 0, duration: 0.45, ease: "power1.inOut" },
    )
    .set(pieces, { y: (i: number) => (i === last ? 0 : rise) }, "+=0.15")
    .to(pieces, {
      opacity: 1,
      y: 0,
      duration: 0.8,
      ease: "power2.out",
      stagger: 0.09,
    });
}

/** Plays a live layer once (from its start), and returns the timeline. */
export function liveTimeline(live: HTMLElement) {
  const pieces = Array.from(live.querySelectorAll<HTMLElement>("[data-piece]"));
  if (pieces.length) return fadeTimeline(live, pieces);
  const counts = Array.from(live.querySelectorAll<HTMLElement>("[data-count]"));
  const draws = Array.from(live.querySelectorAll<HTMLElement>("[data-draw]"));
  // Our typeface (the system UI face, close to the shots' own) isn't
  // quite the shot's: stretch each figure a little so the final
  // value covers exactly the width of the one printed in the shot,
  // and the hand-back to the pixels doesn't jump.
  const faceW = live.offsetWidth;
  for (const el of counts) {
    el.style.transform = "";
    el.textContent = el.dataset.count ?? "";
    const w = el.offsetWidth;
    if (w > 0)
      el.style.transform = `scaleX(${gsap.utils.clamp(0.85, 1.15, ((Number(el.dataset.w) / 1200) * faceW) / w)})`;
  }
  const tl = gsap.timeline();
  tl.set(live, { opacity: 1 }).fromTo(
    draws,
    { scaleX: 1 },
    { scaleX: 0, duration: 1.7, ease: "power2.inOut" },
    0.15,
  );
  for (const el of counts) {
    const text = el.dataset.count ?? "";
    const dim = Number(el.dataset.dim ?? 0);
    const v = { p: 0 };
    const show = () => {
      const t = figure(text, v.p);
      if (!dim) el.textContent = t;
      else {
        const cut = Math.max(0, t.length - dim);
        el.innerHTML = `${t.slice(0, cut)}<span style="color:${el.dataset.soft}">${t.slice(cut)}</span>`;
      }
    };
    tl.fromTo(
      v,
      { p: 0 },
      {
        p: 1,
        duration: COUNT_TIME,
        ease: "power2.out",
        onUpdate: show,
        onStart: show,
      },
      0.15,
    );
  }
  // Hand back to the shot's own pixels.
  tl.to(
    live,
    { opacity: 0, duration: 0.3, ease: "power1.inOut" },
    0.15 + Math.max(COUNT_TIME, 1.7) + 0.1,
  );
  return tl;
}
