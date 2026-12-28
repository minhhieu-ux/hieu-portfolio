"use client";

import { useRef, useState } from "react";
import { rowsOf } from "@/lib/rows";
import { GUIDES } from "@/lib/studio/guide";
import type { Entry } from "@/lib/work";
import {
  playing,
  showing,
  uploadImage,
  uploadVideo,
  videoSize,
  type Block,
  type Files,
} from "./api";
import { GuideText } from "./guide-text";
import { bare, Icon, primary, remove, Section } from "./ui";

type Part = Entry["gallery"][number];
type Shown = Extract<Part, { img: unknown }>;
const isVideo = (f: File) => /^video\//.test(f.type) || /\.mov$/i.test(f.name);
const keyOf = (g: Part) => ("img" in g ? g.img.src : JSON.stringify(g));
const small = (g: Shown) =>
  g.img.width < (g.half ? 1100 : g.video ? 1600 : 1800);
const labelOf = (g: Block) =>
  "site" in g
    ? `Website bấm được: ${g.site}`
    : "app" in g
      ? `App bấm được: ${g.app}`
      : `Phần tương tác: ${g.play}`;

export function move<T>(list: T[], from: number, to: number) {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export function Gallery({
  p,
  slug,
  files,
  blocks,
  onChange,
}: {
  p: Entry;
  slug: string;
  files: Files;
  blocks: Block[]; // built, and on no project's page
  onChange: (patch: (p: Entry) => Entry, files?: Files) => void;
}) {
  const pick = useRef<HTMLInputElement>(null);
  const swap = useRef<string | null>(null); // the one whose file is replaced
  const [busy, setBusy] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [held, setHeld] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const set = (f: (g: Part[]) => Part[]) =>
    onChange((q) => ({ ...q, gallery: f(q.gallery) }));

  // A video keeps its own shape; its first frame is the still under it
  const film = async (file: File) => {
    const { width, height } = await videoSize(file);
    const { makeVideo, firstFrame } = await import("./video");
    const { facts, out } = await makeVideo(
      file,
      { x: 0.5, y: 0.5 },
      (k) => setBusy(`Đang nén ${file.name} ${Math.round(k * 100)}%`),
      [1920, 960],
      [GUIDES.clip.kb, 800],
      width / height,
    );
    setBusy(`Đang tải ${file.name}…`);
    const still = await uploadImage(
      await firstFrame(out[0].data),
      "gallery",
      slug,
    );
    const { src, files } = await uploadVideo(out, "clip", slug);
    const wrong = [
      facts.fps < 50 && `${facts.fps} fps, nên 60`,
      width < 1600 && `rộng ${width} px, nên 1920`,
      facts.seconds > 10.5 && `dài ${facts.seconds.toFixed(1)} giây, nên 4–10`,
    ].filter(Boolean);
    if (wrong.length)
      setErrors((was) => [...was, `${file.name}: ${wrong.join("; ")}.`]);
    return {
      part: { img: still.img, video: src } as Shown,
      files: { ...still.files, ...files },
    };
  };
  const picture = async (file: File) => {
    const made = await uploadImage(file, "gallery", slug);
    return { part: { img: made.img } as Shown, files: made.files };
  };

  const take = async (chosen: File[]) => {
    if (!chosen.length || busy) return;
    if (!slug) return setErrors(["Đặt tên dự án trước rồi hãy thêm ảnh."]);
    const target = swap.current;
    swap.current = null;
    setErrors([]);
    // One at a time, in the order chosen: each shows up as soon as it's done
    for (const [i, file] of (target ? chosen.slice(0, 1) : chosen).entries()) {
      setBusy(`Đang tải ${i + 1}/${target ? 1 : chosen.length}…`);
      try {
        const { part, files } = await (isVideo(file)
          ? film(file)
          : picture(file));
        onChange((q) => {
          if (q.gallery.some((g) => keyOf(g) === keyOf(part))) return q;
          const gallery = target
            ? q.gallery.map((g) =>
                keyOf(g) === target && "img" in g
                  ? { ...part, ...(g.half && { half: true }) }
                  : g,
              )
            : [...q.gallery, part];
          return { ...q, gallery };
        }, files);
      } catch (e) {
        setErrors((was) => [...was, `${file.name}: ${(e as Error).message}`]);
      }
    }
    setBusy("");
  };

  const rows = rowsOf(p.gallery);
  return (
    <Section title={`Ảnh, video trong dự án (${p.gallery.length})`}>
      {!!p.gallery.length && (
        <ol className="flex flex-col gap-3">
          {rows.map((row) => (
            // Two that share a row on the site share a frame here
            <li
              key={keyOf(row[0].pic)}
              className={`grid overflow-hidden rounded-xl border ${row.length > 1 ? "gap-1 border-black sm:grid-cols-2" : "border-black/10"}`}
            >
              {row.map(({ pic: g, k: i }) => (
                <div
                  key={keyOf(g)}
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
                    set((list) => move(list, held, i));
                    setHeld(null);
                  }}
                  className={`flex min-w-0 ${held === i ? "opacity-40" : ""}`}
                >
                  <div className="relative grid aspect-3/2 w-36 shrink-0 place-items-center overflow-hidden bg-black/5 sm:w-56">
                    {"img" in g ? (
                      // eslint-disable-next-line @next/next/no-img-element -- may not be on the site yet
                      <img
                        src={showing(g.img.src, files, 384)}
                        alt=""
                        loading="lazy"
                        draggable={false}
                        className="absolute inset-0 size-full object-contain"
                      />
                    ) : (
                      <span className="px-2 text-center text-[12px] leading-[1.35] font-medium max-sm:self-end max-sm:pb-3 sm:px-10 sm:text-[13px]">
                        {labelOf(g)}
                      </span>
                    )}
                    {"img" in g && g.video && (
                      <>
                        <video
                          src={playing(g.video, files)}
                          muted
                          loop
                          playsInline
                          preload="none"
                          onPointerEnter={(e) =>
                            void e.currentTarget.play().catch(() => {})
                          }
                          onPointerLeave={(e) => e.currentTarget.pause()}
                          className="absolute inset-0 size-full object-contain"
                        />
                        <span className="pointer-events-none absolute top-2 left-2 rounded-full bg-white px-2 py-0.5 text-[11px] font-medium">
                          Video
                        </span>
                      </>
                    )}
                    <button
                      type="button"
                      className={remove}
                      aria-label={`Gỡ ảnh ${i + 1}`}
                      onClick={() => set((l) => l.filter((_, k) => k !== i))}
                    >
                      <Icon name="x" />
                    </button>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-wrap content-center items-center gap-1 p-2 sm:px-4">
                    {"img" in g && (
                      <>
                        <button
                          type="button"
                          aria-pressed={!!g.half}
                          data-half={i}
                          className={`h-8 cursor-pointer rounded-lg px-2 text-[12px] font-medium ${g.half ? "bg-black text-white" : "bg-black/5 hover:bg-black/10"}`}
                          onClick={() => {
                            set((l) =>
                              l.map((x, k) =>
                                k === i && "img" in x
                                  ? { ...x, half: !x.half }
                                  : x,
                              ),
                            );
                            // (moving in or out of a pair's frame drops the focus)
                            requestAnimationFrame(() =>
                              document
                                .querySelector<HTMLElement>(
                                  `[data-half="${i}"]`,
                                )
                                ?.focus({ preventScroll: true }),
                            );
                          }}
                        >
                          Nửa hàng
                        </button>
                        <button
                          type="button"
                          disabled={!!busy}
                          aria-label={`Thay file ${i + 1}`}
                          className="h-8 cursor-pointer rounded-lg px-2 text-[12px] font-medium hover:bg-black/5 disabled:opacity-30"
                          onClick={() => {
                            swap.current = keyOf(g);
                            pick.current?.click();
                          }}
                        >
                          Thay
                        </button>
                      </>
                    )}
                    <span className="ml-auto flex">
                      <button
                        type="button"
                        className={bare}
                        aria-label={`Đưa ảnh ${i + 1} lên trước`}
                        disabled={!i}
                        onClick={() => set((l) => move(l, i, i - 1))}
                      >
                        <Icon name="up" />
                      </button>
                      <button
                        type="button"
                        className={bare}
                        aria-label={`Đưa ảnh ${i + 1} ra sau`}
                        disabled={i === p.gallery.length - 1}
                        onClick={() => set((l) => move(l, i, i + 1))}
                      >
                        <Icon name="down" />
                      </button>
                    </span>
                    {"img" in g && ((g.half && row.length < 2) || small(g)) && (
                      <p className="w-full px-2 text-[12px] font-medium text-[#b3361a]">
                        {[
                          g.half && row.length < 2 && "Chưa có cặp",
                          small(g) && `Ảnh nhỏ, rộng ${g.img.width} px`,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </li>
          ))}
        </ol>
      )}
      {!!blocks.length && (
        <label className="flex flex-wrap items-center gap-3 text-[13px]">
          Thêm phần có sẵn chưa dùng
          <select
            value=""
            onChange={(e) => {
              const b = blocks[+e.target.value];
              if (b) set((l) => [...l, b]);
            }}
            className="h-10 rounded-lg border border-black/10 bg-white px-3"
          >
            <option value="">Chọn…</option>
            {blocks.map((b, i) => (
              <option key={keyOf(b)} value={i}>
                {labelOf(b)}
              </option>
            ))}
          </select>
        </label>
      )}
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
              {busy ||
                "Kéo ảnh, video vào đây, nhiều file một lúc cũng được, hoặc"}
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
              Chọn ảnh, video
            </button>
          </div>
          <input
            ref={pick}
            type="file"
            multiple
            hidden
            data-slot="gallery"
            accept={`${GUIDES.gallery.accept},${GUIDES.clip.accept}`}
            onChange={(e) => {
              void take([...(e.target.files ?? [])]);
              e.target.value = "";
            }}
          />
        </div>
        <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-[auto_auto] md:gap-8">
          {(["gallery", "clip"] as const).map((slot) => (
            <div key={slot} className="flex flex-col gap-3">
              <h3 className="text-[15px] font-medium">{GUIDES[slot].title}</h3>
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
    </Section>
  );
}
