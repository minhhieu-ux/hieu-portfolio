"use client";

import { useEffect, useRef, useState } from "react";
import type { ShotEntry } from "@/lib/shots";
import { slugify } from "@/lib/slug";
import { FRAMED, GUIDES } from "@/lib/studio/guide";
import {
  playing,
  showing,
  sizeOf,
  track,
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
import {
  badge,
  bare,
  Icon,
  plainButton,
  primary,
  remove,
  removed,
  Section,
  Select,
  subtitle,
  Text,
  wrong,
} from "./ui";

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

  // Left with one still to be cut: it's not coming, and nothing waits for it.
  const asked = useRef<((cut: Cut) => void) | null>(null);
  useEffect(() => () => asked.current?.(null), []);
  const cutOf = (file: File, size: Size) =>
    Math.abs(size.width / size.height - 4 / 3) < 0.012
      ? Promise.resolve<Cut>({ x: 0.5, y: 0.5 })
      : new Promise<Cut>((done) => {
          asked.current = done;
          setCrop({ file, size, done });
        }).finally(() => {
          asked.current = null;
          setCrop(null);
        });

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
        <div className="grid items-center gap-6 xl:grid-cols-[1fr_auto] xl:gap-8">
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
              swap.current = null;
              void track(take([...e.dataTransfer.files]));
            }}
            className={`grid min-h-36 place-items-center rounded-xl border border-dashed border-(--md-outline) bg-(--md-low) p-6 text-center ${over ? "ring-3 ring-(--md-primary)" : ""}`}
          >
            <div className="flex flex-col items-center gap-3">
              <p
                className="text-[14px] leading-5 text-(--md-on-surface-variant)"
                aria-live="polite"
              >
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
                void track(take([...(e.target.files ?? [])]));
                e.target.value = "";
              }}
            />
          </div>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-[auto_auto] xl:gap-8">
            {(["shot", "reel"] as const).map((slot) => (
              <div key={slot} className="flex flex-col gap-3">
                <h3 className={subtitle}>{GUIDES[slot].title}</h3>
                <GuideText slot={slot} />
              </div>
            ))}
          </div>
        </div>
        {errors.map((e) => (
          <p key={e} role="alert" className={wrong}>
            {e}
          </p>
        ))}
        {notes.map((n) => (
          <p key={n} className={wrong}>
            {n}
          </p>
        ))}
      </Section>

      <Section title={`Tường ảnh (${items.length})`}>
        {/* The three columns of the Gallery on a wide screen */}
        <div className="grid grid-cols-[repeat(3,minmax(232px,1fr))] gap-3 -mx-4 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6">
          {Array.from({ length: COLUMNS }, (_, c) => (
            <ol
              key={c}
              aria-label={`Cột ${c + 1}`}
              className="flex min-w-0 flex-col gap-3"
            >
              <li className={subtitle}>Cột {c + 1}</li>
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
                      // (a drag in a field selects its text)
                      if (document.activeElement instanceof HTMLInputElement)
                        return e.preventDefault();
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
                    className={`flex flex-col overflow-hidden rounded-xl border border-(--md-outline-variant) ${held === i ? "opacity-40" : ""}`}
                  >
                    <div
                      className="relative grid aspect-4/3 place-items-center overflow-hidden bg-(--md-container)"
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
                        <span className={badge}>
                          {live ? "Màn hình động" : "Video"}
                        </span>
                      )}
                      <button
                        type="button"
                        aria-label={`Gỡ ${s.title || "thẻ này"}`}
                        onClick={() => {
                          onItems((l) => lift(l, i));
                          removed(`Đã gỡ “${s.title || "thẻ này"}”`, () =>
                            // (each back in its place, as it is by now)
                            onItems((l) => [
                              ...items.map(
                                (o) => l.find((n) => n.id === o.id) ?? o,
                              ),
                              ...l.filter(
                                (n) => !items.some((o) => o.id === n.id),
                              ),
                            ]),
                          );
                        }}
                        className={remove}
                      >
                        <Icon name="x" />
                      </button>
                    </div>
                    <div className="flex flex-col gap-2 p-3 pt-4">
                      <Text
                        label="Alt"
                        bad={!s.title.trim()}
                        value={s.title}
                        onChange={(title) => edit(id, (q) => ({ ...q, title }))}
                      />
                      {beside && (
                        <p className={`${wrong} px-1`}>Hai video cạnh nhau</p>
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
                            className="size-10 cursor-pointer rounded-md bg-transparent p-1"
                          />
                        )}
                        {!live && (
                          <button
                            type="button"
                            disabled={!!busy}
                            className={plainButton}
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
          <Select
            label="Đưa màn hình động trở lại"
            value=""
            onChange={(v) => {
              const l = free.find((x) => x.live === v);
              if (l)
                onItems((all) => [
                  ...all,
                  { id: uid(), s: { live: l.live, title: l.title } },
                ]);
            }}
          >
            <option value="">Chọn…</option>
            {free.map((l) => (
              <option key={l.live} value={l.live}>
                {l.title}
              </option>
            ))}
          </Select>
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
