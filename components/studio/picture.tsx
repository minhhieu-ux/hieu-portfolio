"use client";

import { useRef, useState } from "react";
import { GUIDES } from "@/lib/studio/guide";
import type { Img } from "@/lib/work";
import { showing, sizeOf, track, uploadImage, type Files } from "./api";
import { Crop } from "./crop";
import { GuideText } from "./guide-text";
import { quiet, small, wrong } from "./ui";

// One picture in a frame of its own, to change: the portrait, the link preview.
export function Picture({
  slot,
  slug,
  img,
  files,
  ratioName,
  wide,
  onChange,
}: {
  slot: "portrait" | "share";
  slug: string;
  img: Img;
  files: Files;
  ratioName: string;
  wide?: boolean;
  onChange: (img: Img, files: Files) => void;
}) {
  const g = GUIDES[slot];
  const frame = slot === "portrait" ? 210 / 242 : g.width / (g.height ?? 1);
  const pick = useRef<HTMLInputElement>(null);
  const [crop, setCrop] = useState<{
    file: File;
    size: { width: number; height: number };
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  const send = async (file: File, focus?: { x: number; y: number }) => {
    setCrop(null);
    setBusy(true);
    try {
      const made = await uploadImage(file, slot, slug, focus);
      const used = Math.min(made.from[0], made.from[1] * frame);
      setNote(
        `Trên web: ${made.img.width}×${made.img.height}, ${made.kb} KB.${used < g.width / (wide ? 2 : 1.31) ? " Ảnh gốc nhỏ nên sẽ hơi mềm." : ""}`,
      );
      onChange(made.img, made.files);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  const take = async (file?: File) => {
    if (!file) return;
    setError("");
    setNote("");
    try {
      const size = await sizeOf(file);
      if (Math.abs(size.width / size.height - frame) > 0.012)
        setCrop({ file, size });
      else await send(file);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <div
      className={`grid items-start gap-6 ${wide ? "sm:grid-cols-[320px_1fr]" : "sm:grid-cols-[180px_1fr]"}`}
    >
      <div className="flex flex-col gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- may not be on the site yet */}
        <img
          src={showing(img.src, files)}
          alt={`${g.title} đang dùng`}
          style={{ aspectRatio: frame }}
          className={`w-full rounded-xl bg-(--md-container) object-cover ${wide ? "" : "max-w-[180px]"}`}
        />
        <button
          type="button"
          className={`${quiet} self-start`}
          disabled={busy}
          onClick={() => pick.current?.click()}
        >
          {busy ? "Đang tải lên…" : "Thay ảnh"}
        </button>
        <input
          ref={pick}
          type="file"
          hidden
          data-slot={slot}
          accept={g.accept}
          onChange={(e) => {
            void track(take(e.target.files?.[0]));
            e.target.value = "";
          }}
        />
        {note && <p className={small}>{note}</p>}
        {error && (
          <p role="alert" className={wrong}>
            {error}
          </p>
        )}
      </div>
      <GuideText slot={slot} />
      {crop && (
        <Crop
          file={crop.file}
          size={crop.size}
          ratio={frame}
          ratioName={ratioName}
          onCancel={() => setCrop(null)}
          onDone={(focus) => void track(send(crop.file, focus))}
        />
      )}
    </div>
  );
}
