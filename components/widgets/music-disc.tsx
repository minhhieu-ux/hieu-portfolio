"use client";

import Image from "next/image";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { onScreen } from "@/lib/on-screen";
import { isPlaying, onMusicChange, toggleMusic } from "@/lib/music";
import { peeking } from "@/lib/peek";
import dial from "@/public/images/home/dial.svg";
import disc from "@/public/images/home/disc.webp";
import ring from "@/public/images/home/disc-ring.webp";
import playIcon from "@/public/images/home/play.svg";

// Record player from the Home frame (24:1602, component "Frame 15", 200×200):
// the raised dial, a metal disc (100) and an orange button (48).
//   State=Default — paused: play icon.
//   State=Enable  — playing: pause icon, plus the ring of ticks around it.
// It is the site's one sound switch: on, the lo-fi loop plays (lib/music.ts)
// and clicks and games make their sounds; off, the whole site is silent.
// While on, the disc spins and the tick ring turns slowly; turning it off
// lets them coast to a stop. On by default, from the moment
// the browser allows sound (autoMusic).

// Position it from outside (e.g. `absolute …`): it fills that box.
export function MusicDisc({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const spin = useRef<gsap.core.Tween[]>([]);
  const seen = useRef(true); // it only spins on screen
  const playing = useSyncExternalStore(onMusicChange, isPlaying, () => false);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        spin.current = [
          gsap.to("[data-disc]", { rotation: 360, duration: 6, ease: "none", repeat: -1 }),
          gsap.to("[data-ring]", { rotation: -360, duration: 40, ease: "none", repeat: -1 }),
        ];
        spin.current.forEach((t) => t.timeScale(isPlaying() ? 1 : 0));
        const off = onScreen(ref.current!, (now) => {
          seen.current = now;
          spin.current.forEach((t) => t.paused(!now || !isPlaying()));
        });
        return () => {
          off();
          spin.current = [];
        };
      });
    },
    { scope: ref },
  );

  // Spin up / coast down with the music.
  useEffect(() => {
    spin.current.forEach((t) => {
      if (playing && seen.current) t.play();
      // overwrite: a quick off → on must not let the older coast-down win.
      gsap.to(t, {
        timeScale: playing ? 1 : 0,
        duration: playing ? 0.6 : 1.4,
        ease: playing ? "power2.out" : "power2.inOut",
        overwrite: true,
        onComplete: () => {
          if (!isPlaying()) t.pause();
        },
      });
    });
  }, [playing]);

  return (
    <button
      ref={ref}
      type="button"
      data-still
      onClick={toggleMusic}
      aria-pressed={playing}
      aria-label="Sound and music"
      {...peeking("music")}
      className={`cursor-pointer rounded-full ${className}`}
    >
      <Image
        src={dial}
        alt=""
        className="pointer-events-none absolute top-[-4%] left-[-3%] h-[108%] w-[106%] max-w-none"
      />

      {/* Enable: ring of ticks (194×192, centred) */}
      <Image
        data-ring
        src={ring}
        alt=""
        sizes="(min-width: 1024px) and (orientation: landscape) 10vw, 45vw"
        className={`pointer-events-none absolute top-[2%] left-[1.5%] h-[96%] w-[97%] max-w-none transition-opacity duration-500 ${
          playing ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Metal disc (100, centred) */}
      <span className="pointer-events-none absolute top-1/4 left-1/4 size-1/2 overflow-clip rounded-full bg-[#bab9b9]">
        <Image data-disc src={disc} alt="" sizes="(min-width: 1024px) and (orientation: landscape) 6vw, 25vw" className="size-full" />
      </span>

      {/* Button (48, centred): play when paused, pause while playing */}
      {playing ? (
        <span className="pointer-events-none absolute top-[38%] left-[38%] size-[24%] rounded-full bg-accent">
          <span className="absolute top-[35.4%] left-[37.5%] h-[29.2%] w-[6.25%] bg-white" />
          <span className="absolute top-[35.4%] left-[56.25%] h-[29.2%] w-[6.25%] bg-white" />
        </span>
      ) : (
        <Image
          src={playIcon}
          alt=""
          className="pointer-events-none absolute top-[38%] left-[38%] size-[24%]"
        />
      )}
    </button>
  );
}
