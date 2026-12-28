"use client";

import { useRef, useState } from "react";
import type { ShotEntry } from "@/lib/shots";
import { slugify } from "@/lib/slug";
import { FRAMED, GUIDES } from "@/lib/studio/guide";
import {
  playing,
  showing,
  sizeOf,
  uid,
  uploadImage,
  uploadVideo,
  videoSize,
  type Files,
  type Live,
  type ShotItem,
} from "./api";
import { add, COLUMNS, place, take as lift } from "./columns";
import { Crop } from "./crop";
import { GuideText } from "./guide-text";
import { bare, Icon, primary, remove, Section } from "./ui";

type Size = { width: number; height: number };
type Cut = { x: number; y: number } | "whole" | null; // null: not after all
const isVideo = (f: File) => /^video\//.test(f.type) || /\.mov$/i.test(f.name);

// "Vet_clinic-final 2.png" → "Vet clinic final 2"
const titleFrom = (name: string) => {
  const t = name
    .replace(/\.\w+$/, "")
    .replace(/[_-]+/g, " ")
    .trim();
  return (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 80);
};

export function Shots({
  items,
  files,
  lives,
  onItems,
}: {
  items: ShotItem[];
  files: Files;
  lives: Live[];
  onItems: (change: (all: ShotItem[]) => ShotItem[], files?: Files) => void;
}) {
  const pick = useRef<HTMLInputElement>(null);
  const swap = useRef<string | null>(null); // the card whose file is replaced
  const [busy, setBusy] = useState("");
  const [notes, setNotes] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [held, setHeld] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const [crop, setCrop] = useState<{
    file: File;
    size: Size;
    done: (cut: Cut) => void;
  } | null>(null);

  const cutOf = (file: File, size: Size) =>
    Math.abs(size.width / size.height - 4 / 3) < 0.012
      ? Promise.resolve<Cut>({ x: 0.5, y: 0.5 })
      : new Promise<Cut>((done) => setCrop({ file, size, done })).finally(() =>
          setCrop(null),
        );

  const make = async (
    file: File,
  ): Promise<{ s: ShotEntry; files: Files; note?: string } | null> => {
    const title = titleFrom(file.name) || "Untitled";
    const slug = slugify(title).slice(0, 48).replace(/-$/, "") || "shot";
    if (!isVideo(file)) {
      const cut = await cutOf(file, await sizeOf(file));
      if (!cut || cut === "whole") return null;
      const made = await uploadImage(file, "shot", slug, cut);
      return {
        s: { title, image: made.img },
        files: made.files,
        note:
          made.img.width < GUIDES.shot.width
            ? `${title}: chỉ rộng ${made.img.width} px, nên xuất 1200×900.`
            : undefined,
      };
    }
    const cut = await cutOf(file, await videoSize(file));
    if (!cut) return null;
    const { makeVideo, firstFrame } = await import("./video");
    const { facts, out } = await makeVideo(
      file,
      cut === "whole" ? { x: 0.5, y: 0.5 } : cut,
      (k) => setBusy(`Đang nén ${title} ${Math.round(k * 100)}%`),
      [1280, 800],
      [GUIDES.reel.kb, 450],
      cut === "whole" ? FRAMED : 4 / 3,
    );
    setBusy(`Đang tải ${title}…`);
    const still = await firstFrame(out[0].data);
    const [video, poster] = [
      await uploadVideo(out, "reel", slug),
      await uploadImage(still, "poster", slug),
    ];
    return {
      s: {
        title,
        image: poster.img,
        video: {
          src: video.src,
          bg: "#14161a",
          ...(cut === "whole" ? {} : { full: true }),
        },
      },
      files: { ...video.files, ...poster.files },
      note:
        [
          facts.fps < 50 && `${facts.fps} fps, nên 60`,
          (facts.seconds < 3 || facts.seconds > 13.5) &&
            `dài ${facts.seconds.toFixed(1)} giây, nên 4–10`,
        ]
          .filter(Boolean)
          .join("; ")
          .replace(/^(?=.)/, `${title}: `) || undefined,
    };
  };

  const take = async (chosen: File[]) => {
    if (!chosen.length || busy) return;
    const target = swap.current;
    swap.current = null;
    setErrors([]);
    setNotes([]);
    const list = target ? chosen.slice(0, 1) : chosen;
    // (each goes on top of a column)
    for (const [i, file] of list.entries()) {
      setBusy(`Đang tải ${i + 1}/${list.length}…`);
      try {
        const made = await make(file);
        if (!made) continue;
        const { s, note } = made;
        if (note) setNotes((n) => [...n, note]);
        onItems((all) => {
          const same = (o: ShotItem) =>
            "image" in o.s &&
            "image" in s &&
            o.s.image.src === s.image.src &&
            o.id !== target;
          if (all.some(same)) return all;
          if (target)
            return all.map((o) =>
              o.id === target ? { ...o, s: { ...s, title: o.s.title } } : o,
            );
          return add(all, { id: uid(), s });
        }, made.files);
      } catch (e) {
        setErrors((was) => [...was, `${file.name}: ${(e as Error).message}`]);
      }
    }
    setBusy("");
  };
  const edit = (id: string, f: (s: ShotEntry) => ShotEntry) =>
    onItems((all) => all.map((o) => (o.id === id ? { ...o, s: f(o.s) } : o)));
  const film = (o?: ShotItem) =>
    !!o && "image" in o.s && !!(o.s as { video?: unknown }).video;
  const free = lives.filter(
    (l) => !items.some((o) => "live" in o.s && o.s.live === l.live),
  );

  return (
    <div className="flex flex-col gap-3">
      <Section title="Thêm ảnh, video">
        <div className="grid items-center gap-6 md:grid-cols-[1fr_auto] md:gap-8">
          <div
            onDragOver={(e) => {
              if (!e.dataTransfer.types.includes("Files")) return;
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              if (!e.dataTransfer.files.length) return;
              e.preventDefault();
              setOver(false);
              void take([...e.dataTransfer.files]);
            }}
            className={`grid min-h-36 place-items-center rounded-xl border border-dashed border-black/25 bg-black/[0.03] p-6 text-center ${over ? "ring-2 ring-accent" : ""}`}
          >
            <div className="flex flex-col items-center gap-3">
              <p className="text-[13px] text-black/60" aria-live="polite">
                {busy || "Kéo ảnh, video vào đây, hoặc"}
              </p>
              <button
                type="button"
                className={primary}
                disabled={!!busy}
                onClick={() => {
                  swap.current = null;
                  pick.current?.click();
                }}
              >
                Chọn file
              </button>
            </div>
            <input
              ref={pick}
              type="file"
              multiple
              hidden
              data-slot="shots"
              accept={`${GUIDES.shot.accept},${GUIDES.reel.accept}`}
              onChange={(e) => {
                void take([...(e.target.files ?? [])]);
                e.target.value = "";
              }}
            />
          </div>
          <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-[auto_auto] md:gap-8">
            {(["shot", "reel"] as const).map((slot) => (
              <div key={slot} className="flex flex-col gap-3">
                <h3 className="text-[15px] font-medium">
                  {GUIDES[slot].title}
                </h3>
                <GuideText slot={slot} />
              </div>
            ))}
          </div>
        </div>
        {errors.map((e) => (
          <p
            key={e}
            role="alert"
            className="text-[13px] font-medium text-[#b3361a]"
          >
            {e}
          </p>
        ))}
        {notes.map((n) => (
          <p key={n} className="text-[13px] font-medium text-[#b3361a]">
            {n}
          </p>
        ))}
      </Section>

      <Section title={`Tường ảnh (${items.length})`}>
        {/* The three columns of the Gallery on a wide screen */}
        <div className="grid grid-cols-[repeat(3,minmax(210px,1fr))] gap-3 max-md:-mx-4 max-md:overflow-x-auto max-md:px-4 sm:max-md:-mx-6 sm:max-md:px-6">
          {Array.from({ length: COLUMNS }, (_, c) => (
            <ol
              key={c}
              aria-label={`Cột ${c + 1}`}
              className="flex min-w-0 flex-col gap-3"
            >
              <li className="text-[13px] font-medium">Cột {c + 1}</li>
              {items.map((o, i) => {
                if (i % COLUMNS !== c) return null;
                const { s, id } = o;
                const live = "live" in s ? s.live : null;
                const src = live
                  ? (lives.find((l) => l.live === live)?.src ?? "")
                  : (s as { image: { src: string } }).image.src;
                const video = "image" in s ? s.video : undefined;
                const beside = film(o) && film(items[i - 1]) && i % 3 > 0;
                return (
                  <li
                    key={id}
                    draggable
                    onDragStart={(e) => {
                      setHeld(i);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnd={() => setHeld(null)}
                    onDragOver={(e) => held !== null && e.preventDefault()}
                    onDrop={(e) => {
                      if (held === null) return;
                      e.preventDefault();
                      onItems((all) => place(all, held, i));
                      setHeld(null);
                    }}
                    className={`flex flex-col overflow-hidden rounded-xl border border-black/10 ${held === i ? "opacity-40" : ""}`}
                  >
                    <div
                      className="relative grid aspect-4/3 place-items-center overflow-hidden bg-black/5"
                      style={{ backgroundColor: video?.bg }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- may not be on the site yet */}
                      <img
                        src={showing(src, files, 384)}
                        alt=""
                        loading="lazy"
                        draggable={false}
                        className={
                          video && !video.full
                            ? "w-[88%] rounded-md"
                            : "size-full object-cover"
                        }
                      />
                      {video && (
                        <video
                          key={video.src}
                          src={playing(video.src, files)}
                          muted
                          loop
                          playsInline
                          preload="none"
                          onPointerEnter={(e) =>
                            void e.currentTarget.play().catch(() => {})
                          }
                          onPointerLeave={(e) => e.currentTarget.pause()}
                          className={`absolute ${video.full ? "inset-0 size-full object-cover" : "w-[88%] rounded-md"}`}
                        />
                      )}
                      {(live || video) && (
                        <span className="pointer-events-none absolute top-2 left-2 rounded-full bg-white px-2 py-0.5 text-[11px] font-medium">
                          {live ? "Màn hình động" : "Video"}
                        </span>
                      )}
                      <button
                        type="button"
                        aria-label={`Gỡ ${s.title || "thẻ này"}`}
                        onClick={() => onItems((l) => lift(l, i))}
                        className={remove}
                      >
                        <Icon name="x" />
                      </button>
                    </div>
                    <div className="flex flex-col gap-1 p-2">
                      <label className="flex items-baseline gap-2 px-1 text-[12px]">
                        <span className="text-black/50">Alt</span>
                        <input
                          value={s.title}
                          onChange={(e) =>
                            edit(id, (q) => ({ ...q, title: e.target.value }))
                          }
                          className={`w-full min-w-0 border-b bg-transparent py-1 text-[16px] outline-none focus:border-black/40 sm:text-[13px] ${s.title.trim() ? "border-transparent hover:border-black/15" : "border-[#b3361a]"}`}
                        />
                      </label>
                      {beside && (
                        <p className="px-1 text-[12px] font-medium text-[#b3361a]">
                          Hai video cạnh nhau
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-0.5">
                        {video && !video.full && (
                          <input
                            type="color"
                            aria-label={`Màu nền thẻ ${i + 1}`}
                            title="Màu nền"
                            value={video.bg}
                            onChange={(e) =>
                              edit(id, (q) =>
                                "image" in q && q.video
                                  ? {
                                      ...q,
                                      video: { ...q.video, bg: e.target.value },
                                    }
                                  : q,
                              )
                            }
                            className="h-8 w-9 cursor-pointer rounded-md bg-transparent"
                          />
                        )}
                        {!live && (
                          <button
                            type="button"
                            disabled={!!busy}
                            className="h-9 cursor-pointer rounded-lg px-2 text-[12px] font-medium hover:bg-black/5 disabled:opacity-30"
                            aria-label={`Thay file thẻ ${i + 1}`}
                            onClick={() => {
                              swap.current = id;
                              pick.current?.click();
                            }}
                          >
                            Thay
                          </button>
                        )}
                        <span className="ml-auto flex">
                          {(
                            [
                              ["up", "lên", i - COLUMNS, true],
                              ["down", "xuống", i + COLUMNS, true],
                              ["back", "sang cột trái", i - 1, c > 0],
                              [
                                "right",
                                "sang cột phải",
                                i + 1,
                                c < COLUMNS - 1,
                              ],
                            ] as const
                          ).map(([icon, way, to, ok]) => (
                            <button
                              key={icon}
                              type="button"
                              className={bare}
                              aria-label={`Đưa ${s.title || "thẻ này"} ${way}`}
                              disabled={!ok || !(to in items)}
                              onClick={() => onItems((l) => place(l, i, to))}
                            >
                              <Icon name={icon} />
                            </button>
                          ))}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          ))}
        </div>
        {!!free.length && (
          <label className="flex flex-wrap items-center gap-3 text-[13px]">
            Đưa màn hình động trở lại
            <select
              value=""
              onChange={(e) => {
                const l = free.find((x) => x.live === e.target.value);
                if (l)
                  onItems((all) => [
                    ...all,
                    { id: uid(), s: { live: l.live, title: l.title } },
                  ]);
              }}
              className="h-10 rounded-lg border border-black/10 bg-white px-3"
            >
              <option value="">Chọn…</option>
              {free.map((l) => (
                <option key={l.live} value={l.live}>
                  {l.title}
                </option>
              ))}
            </select>
          </label>
        )}
      </Section>
      {crop && (
        <Crop
          file={crop.file}
          size={crop.size}
          onCancel={() => crop.done(null)}
          onWhole={
            isVideo(crop.file) && crop.size.width / crop.size.height > 1.5
              ? () => crop.done("whole")
              : undefined
          }
          onDone={crop.done}
        />
      )}
    </div>
  );
}
