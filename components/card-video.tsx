"use client";

import { useEffect, useRef } from "react";
import { sizesOf } from "@/lib/clips";
import { MOTION_OK } from "@/lib/gsap";

// All projects: the card of a project with a cover video (`cover.video`, 4:3,
// silent) plays it, over and over, for as long as the card is in view and no
// case study is open. The cover picture stays underneath: it's there until
// the video runs, and it's what opens into the case study. Nothing is loaded
// before the card first comes into view, nor at all with reduced motion or
// the browser's data saver on.
// (A case study's videos play the same way: components/work-detail.tsx.)
export function CardVideo({
  src,
  paused = false,
}: {
  src: string;
  paused?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    const saving = (navigator as { connection?: { saveData?: boolean } })
      .connection?.saveData;
    if (!v || paused || saving || !window.matchMedia(MOTION_OK).matches) return;
    const show = () => void (v.style.opacity = "1");
    v.addEventListener("playing", show);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return v.pause();
      if (!v.src) {
        const [large, small] = sizesOf(src);
        const wide = v.clientWidth * Math.min(devicePixelRatio, 2);
        v.src = `${src}-${wide > small * 1.12 ? large : small}.mp4`;
      }
      v.play().catch(() => {}); // (not allowed, or gone: the cover stays)
    });
    io.observe(v);
    return () => {
      io.disconnect();
      v.removeEventListener("playing", show);
      v.pause();
      v.style.opacity = "0";
    };
  }, [src, paused]);

  return (
    <video
      ref={ref}
      data-loop
      aria-hidden
      muted
      loop
      playsInline
      preload="none"
      style={{ opacity: 0 }}
      className="absolute inset-0 size-full object-cover transition-[opacity,transform] duration-700 ease-out group-hover:scale-[1.03] group-focus-visible:scale-[1.03]"
    />
  );
}

/** In a copy of a card: the video's frame of the moment in its place (a copied
 *  video would start out blank), or nothing if it isn't showing. */
export function stillVideo(card: HTMLElement, copy: HTMLElement) {
  const from = card.querySelector<HTMLVideoElement>("video[data-loop]");
  const to = copy.querySelector<HTMLVideoElement>("video[data-loop]");
  if (!from || !to) return;
  if (from.style.opacity !== "1" || !from.videoWidth) return to.remove();
  const still = document.createElement("canvas");
  still.width = from.videoWidth;
  still.height = from.videoHeight;
  still.getContext("2d")?.drawImage(from, 0, 0);
  still.className = "absolute inset-0 size-full object-cover";
  still.dataset.loop = "";
  to.replaceWith(still);
}
