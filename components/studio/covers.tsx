"use client";

import { useRef, useState } from "react";
import { GUIDES, VIDEO_GOOD } from "@/lib/studio/guide";
import type { Cover, Entry } from "@/lib/work";
import {
  playing,
  showing,
  sizeOf,
  uploadImage,
  uploadVideo,
  videoSize,
  type Files,
} from "./api";
import { Crop } from "./crop";
import { GuideText } from "./guide-text";
import { toneOf } from "./tone";
import { quiet, Section } from "./ui";

type CoverSlot = keyof Cover;
type Change = (patch: (p: Entry) => Entry, files?: Files) => void;

const BLANK_TINT = "#868686";

export function Covers({
  p,
  slug,
  files,
  onChange,
}: {
  p: Entry;
  slug: string;
  files: Files;
  onChange: Change;
}) {
  return (
    <Section
      title="Cover"
      note="Ba loại, đều khung 4:3. Desktop là bắt buộc; Mobile và Video để trống thì dùng ảnh Desktop thay."
    >
      <div className="grid gap-6 md:grid-cols-3 md:gap-5">
        {(["desktop", "mobile", "video"] as const).map((slot) => (
          <CoverBox
            key={slot}
            slot={slot}
            p={p}
            slug={slug}
            files={files}
            onChange={onChange}
          />
        ))}
      </div>
      {p.cover.desktop && <Previews p={p} files={files} />}
    </Section>
  );
}

function CoverBox({
  slot,
  p,
  slug,
  files,
  onChange,
}: {
  slot: CoverSlot;
  p: Entry;
  slug: string;
  files: Files;
  onChange: Change;
}) {
  const g = GUIDES[slot];
  const pick = useRef<HTMLInputElement>(null);
  const [crop, setCrop] = useState<{
    file: File;
    size: { width: number; height: number };
  } | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notes, setNotes] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  const has = p.cover[slot];

  const take = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setNotes([]);
    if (!slug) return setError("Đặt tên dự án trước rồi hãy thêm ảnh.");
    try {
      const size = await (slot === "video" ? videoSize(file) : sizeOf(file));
      const ratio = size.width / size.height;
      if (Math.abs(ratio - 4 / 3) > 0.012) setCrop({ file, size });
      else await send(file, { x: 0.5, y: 0.5 });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const send = async (file: File, focus: { x: number; y: number }) => {
    setCrop(null);
    setBusy("Đang tải lên…");
    try {
      if (slot === "video") {
        setBusy("Đang nén video 0%");
        const { makeVideo } = await import("./video");
        const { facts, out } = await makeVideo(
          file,
          focus,
          (k) => setBusy(`Đang nén video ${Math.round(k * 100)}%`),
          [1280, 800],
          [g.kb, 700],
        );
        setBusy("Đang tải lên…");
        const { src, files: added } = await uploadVideo(out, slot, slug);
        const kb = Math.round(out[0].data.byteLength / 1024);
        const [low, high] = VIDEO_GOOD;
        setNotes(
          [
            `Gốc ${facts.width}×${facts.height}, ${facts.seconds.toFixed(1)} giây, ${facts.fps} fps. Đã nén còn ${kb} KB.`,
            facts.fps < 50 &&
              `Video ${facts.fps} fps: chạy sẽ kém mượt hơn 60 fps.`,
            (facts.seconds < low - 0.5 || facts.seconds > high + 0.5) &&
              `Dài ${facts.seconds.toFixed(1)} giây, nên từ ${low} đến ${high} giây.`,
            Math.min(facts.width, (facts.height * 4) / 3) < g.width - 8 &&
              "Video gốc nhỏ hơn 1280×960 nên sẽ hơi mềm.",
          ].filter((n) => typeof n === "string"),
        );
        onChange(
          (q) => ({
            ...q,
            cover: { ...q.cover, video: src },
          }),
          added,
        );
      } else {
        const made = await uploadImage(file, slot, slug, focus);
        const tone =
          slot === "desktop" && p.tint === BLANK_TINT
            ? await toneOf(showing(made.img.src, made.files))
            : null;
        const used = Math.min(made.from[0], (made.from[1] * 4) / 3);
        setNotes(
          [
            `Gốc ${made.from.join("×")}. Trên web: ${made.img.width}×${made.img.height}, ${made.kb} KB.`,
            used < g.width * 0.98 &&
              `Phần dùng được chỉ rộng ${Math.round(used)} px, nên xuất ${g.width} px để nét trên màn hình lớn.`,
          ].filter((n) => typeof n === "string"),
        );
        onChange(
          (q) => ({
            ...q,
            cover: { ...q.cover, [slot]: made.img },
            ...(slot === "desktop" && {
              og: made.og ?? q.og,
              backdrop: made.backdrop,
              tint: tone?.tint ?? q.tint,
            }),
          }),
          made.files,
        );
      }
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy("");
  };

  const fallback = slot !== "desktop" && !has && p.cover.desktop;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[15px] font-medium">{g.title}</h3>
        <span className="text-[12px] text-black/50">
          {slot === "desktop" ? "bắt buộc" : "không bắt buộc"}
        </span>
      </div>
      <button
        type="button"
        disabled={!!busy}
        onClick={() => pick.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (!busy) void take(e.dataTransfer.files[0]);
        }}
        aria-label={`${has ? "Thay" : "Chọn"} cover ${g.title}`}
        className={`relative aspect-4/3 w-full cursor-pointer overflow-hidden rounded-xl bg-black/5 text-[13px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${has ? "" : "border border-dashed border-black/25"} ${over ? "ring-2 ring-accent" : ""}`}
      >
        {slot === "video" && p.cover.video ? (
          <CoverVideo src={p.cover.video} files={files} />
        ) : (
          (has || fallback) && (
            // eslint-disable-next-line @next/next/no-img-element -- may not be on the site yet
            <img
              src={showing(
                (slot === "mobile" && p.cover.mobile) || p.cover.desktop
                  ? ((slot === "mobile" && p.cover.mobile) || p.cover.desktop)
                      .src
                  : "",
                files,
              )}
              alt=""
              className={`absolute inset-0 size-full object-cover ${fallback ? "opacity-20" : ""}`}
            />
          )
        )}
        {(busy || !has) && (
          <span
            className={`absolute inset-0 grid place-items-center p-4 text-center font-medium ${busy ? "bg-white/85" : ""}`}
            aria-live="polite"
          >
            {busy ||
              (fallback
                ? "Đang dùng ảnh Desktop. Bấm để thêm riêng."
                : "Bấm hoặc kéo file vào đây")}
          </span>
        )}
      </button>
      <input
        ref={pick}
        type="file"
        accept={g.accept}
        hidden
        data-slot={slot}
        onChange={(e) => {
          void take(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {has && (
        <div className="flex gap-2">
          <button
            type="button"
            className={quiet}
            disabled={!!busy}
            onClick={() => pick.current?.click()}
          >
            Thay
          </button>
          {slot !== "desktop" && (
            <button
              type="button"
              className={quiet}
              disabled={!!busy}
              onClick={() => {
                setNotes([]);
                onChange((q) => {
                  const cover: Cover = { ...q.cover };
                  delete cover[slot];
                  return { ...q, cover };
                });
              }}
            >
              Gỡ
            </button>
          )}
        </div>
      )}
      {error && (
        <p
          role="alert"
          className="text-[13px] leading-[1.45] font-medium text-[#b3361a]"
        >
          {error}
        </p>
      )}
      {notes.map((n, i) => (
        <p
          key={n}
          className={`text-[12px] leading-[1.45] ${i ? "font-medium text-[#b3361a]" : "text-black/60"}`}
        >
          {n}
        </p>
      ))}
      <GuideText slot={slot} />
      {crop && (
        <Crop
          file={crop.file}
          size={crop.size}
          onCancel={() => setCrop(null)}
          onDone={(focus) => void send(crop.file, focus)}
        />
      )}
    </div>
  );
}

function CoverVideo({ src, files }: { src: string; files: Files }) {
  return (
    <video
      key={src}
      src={playing(src, files)}
      muted
      loop
      autoPlay
      playsInline
      className="absolute inset-0 size-full object-cover"
    />
  );
}

// How the cover comes out in the places that cut it differently.
function Previews({ p, files }: { p: Entry; files: Files }) {
  const desk = showing(p.cover.desktop.src, files);
  const phone = p.cover.mobile ? showing(p.cover.mobile.src, files) : desk;
  const fit = p.flat
    ? { objectFit: "contain" as const, backgroundColor: p.flat }
    : { objectFit: "cover" as const };
  const all = [
    { label: "Màn Work", ratio: "6/5", src: desk, fit },
    { label: "All projects, ô cao", ratio: "473/509", src: desk, fit },
    {
      label: "Trang dự án trên điện thoại",
      ratio: "4/3",
      src: phone,
      fit: p.cover.mobile ? { objectFit: "cover" as const } : fit,
      title: true,
    },
    {
      label: "Ảnh xem trước khi gửi link",
      ratio: "1200/630",
      src: p.og ? showing(p.og, files) : desk,
      fit: { objectFit: "cover" as const },
    },
  ];
  return (
    <div className="flex flex-col gap-3 border-t border-black/10 pt-5">
      <h3 className="text-[15px] font-medium">Xem trước ở từng chỗ</h3>
      <div className="grid grid-cols-2 items-start gap-4 sm:grid-cols-4">
        {all.map(({ label, ratio, src, fit, title }) => (
          <figure key={label} className="flex flex-col gap-2">
            <div
              className="relative overflow-hidden rounded-lg"
              style={{ aspectRatio: ratio }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- may not be on the site yet */}
              <img src={src} alt="" className="size-full" style={fit} />
              {title && (
                <>
                  <span className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-[#14161a]/70 to-transparent" />
                  <span className="absolute bottom-2 left-2 text-[14px] leading-tight font-medium text-white">
                    {p.name}
                  </span>
                </>
              )}
            </div>
            <figcaption className="text-[12px] text-black/60">
              {label}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
