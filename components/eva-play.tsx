"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { MOTION_OK } from "@/lib/gsap";
import { useNear } from "@/components/use-near";

// EVA#2's "Featured artists", as on the real website (eva-identity.com): four
// capsules, each with its emblem; hover one and the emblem gives way to a
// film, a glow that turns into the artist. Leave, and the emblem is back.
// Touch screens have no hover: the films play one after another while the
// card is on screen, and a tap picks one.
//
// Sizes are the website's own at 1920 wide, times --e. Its words are pictures
// (its typefaces aren't ours to embed). Phones: two by two, names only.
const ARTISTS = [
  ["gydient", "Detecting: Gydient. Physical ID: Nguyễn Trà Giang"],
  ["yenjii", "Classifying: Yenjii. Physical ID: Vũ Hải Yến"],
  ["antransax", "Translating: Antransax. Physical ID: Trần Đàm An Phúc"],
  ["danestla", "Synthesizing: Danestla. Physical ID: Nguyễn Phan Thảo Đan"],
] as const;
const DIR = "/images/work/eva/artists";
const FADE = 250; // ms, as on the website

export function EvaPlay() {
  const stage = useRef<HTMLDivElement>(null);
  const films = useRef<(HTMLVideoElement | null)[]>([]);
  const { near, seen } = useNear(stage);
  const [on, setOn] = useState(-1);
  const [touch, setTouch] = useState(false); // no hover: they take turns

  useEffect(() => {
    if (!seen) return;
    const turns =
      window.matchMedia("(hover: none)").matches &&
      window.matchMedia(MOTION_OK).matches;
    const start = window.setTimeout(() => {
      setTouch(turns);
      if (turns) setOn(0);
    }, 400);
    return () => {
      window.clearTimeout(start);
      setOn(-1);
    };
  }, [seen]);

  // The one that's on plays from its start; the last one stops once faded.
  useEffect(() => {
    const film = films.current[on];
    if (!film) return;
    film.currentTime = 0;
    film.play().catch(() => {});
    return () => {
      window.setTimeout(() => {
        if (film.dataset.on !== "true") film.pause();
      }, FADE);
    };
  }, [on]);

  // Without hover they play in turn: only this one and the next load.
  const byTurns = near && window.matchMedia("(hover: none)").matches;
  const soon = (i: number) =>
    i === Math.max(on, 0) || i === (on + 1) % ARTISTS.length;

  const text = (
    id: string,
    part: string,
    w: number,
    h: number,
    className: string,
  ) => (
    <Image
      src={`${DIR}/${id}-${part}.webp`}
      alt=""
      width={w * 2}
      height={h * 2}
      unoptimized
      draggable={false}
      className={`absolute left-1/2 max-w-none -translate-x-1/2 ${className}`}
      style={{ width: `calc(var(--e) * ${w})` }}
    />
  );

  return (
    <div
      ref={stage}
      role="group"
      aria-label="EVA#2: Featured artists, interactive"
      className="@container-size absolute inset-0 overflow-clip bg-[#020126]"
    >
      <div className="flex size-full flex-col items-center justify-center gap-[calc(var(--e)*76)] [--e:calc(100cqw/1920)] @max-[600px]:gap-[calc(var(--e)*56)] @max-[600px]:[--e:min(100cqw/960,100cqh/1400)]">
        <Image
          src={`${DIR}/heading.webp`}
          alt="EVA#2: Featured artists"
          width={1240}
          height={104}
          unoptimized
          draggable={false}
          className="w-[calc(var(--e)*620)] max-w-none"
        />
        <div className="grid grid-cols-4 gap-[calc(var(--e)*24)] @max-[600px]:grid-cols-2 @max-[600px]:gap-[calc(var(--e)*36)]">
          {ARTISTS.map(([id, label], i) => (
            <div
              key={id}
              role="img"
              aria-label={label}
              onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)}
              onPointerLeave={(e) => e.pointerType === "mouse" && setOn(-1)}
              onClick={() => touch && setOn(i)}
              className="relative h-[calc(var(--e)*744)] w-[calc(var(--e)*434)] rounded-full bg-[#020126] shadow-[0_calc(var(--e)*8.56)_calc(var(--e)*28.53)_rgb(1_42_224/0.8)] @max-[600px]:h-[calc(var(--e)*560)]"
            >
              <div className="absolute top-[calc(var(--e)*16)] left-[calc(var(--e)*16)] size-[calc(var(--e)*402)] overflow-clip rounded-full">
                <Image
                  src={`${DIR}/${id}.webp`}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) and (orientation: landscape) 16vw, 45vw"
                  draggable={false}
                />
                {near && (
                  <video
                    ref={(el) => {
                      films.current[i] = el;
                    }}
                    src={`/videos/eva/${id}.mp4`}
                    data-on={on === i}
                    muted
                    playsInline
                    loop={!touch}
                    preload={byTurns && !soon(i) ? "none" : "auto"}
                    onEnded={() => setOn((i + 1) % ARTISTS.length)}
                    className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-250 ease-out data-[on=true]:opacity-100"
                  />
                )}
              </div>
              {text(
                id,
                "tag",
                402,
                32,
                "top-[calc(var(--e)*467)] @max-[600px]:hidden",
              )}
              {text(
                id,
                "name",
                270,
                60,
                "top-[calc(var(--e)*507)] @max-[600px]:top-[calc(var(--e)*438)]",
              )}
              {text(
                id,
                "id",
                300,
                60,
                "top-[calc(var(--e)*579)] @max-[600px]:hidden",
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
