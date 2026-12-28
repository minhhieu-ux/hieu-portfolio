"use client";

import { useEffect, useRef, useState } from "react";
import { primary, quiet } from "./ui";

// A picture or video that isn't the right shape: which part of it to keep. Only one of
// the two directions has any room to move in.
export function Crop({
  file,
  size,
  ratio = 4 / 3,
  ratioName = "4:3",
  onWhole,
  onDone,
  onCancel,
}: {
  file: File;
  size: { width: number; height: number };
  ratio?: number;
  ratioName?: string;
  /** Offered for recordings: not cut, on a coloured card. */
  onWhole?: () => void;
  onDone: (focus: { x: number; y: number }) => void;
  onCancel: () => void;
}) {
  const box = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLImageElement & HTMLVideoElement>(null);
  const [at, setAt] = useState(0.5);
  const drag = useRef<{ from: number; at: number } | null>(null);
  const wide = size.width / size.height > ratio;
  const part = wide
    ? (size.height * ratio) / size.width
    : size.width / ratio / size.height;

  useEffect(() => {
    const u = URL.createObjectURL(file);
    if (media.current) media.current.src = u;
    box.current?.showModal();
    return () => URL.revokeObjectURL(u);
  }, [file]);

  const frame = {
    [wide ? "width" : "height"]: `${part * 100}%`,
    [wide ? "left" : "top"]: `${at * (1 - part) * 100}%`,
  };
  return (
    <dialog
      ref={box}
      aria-label="Chọn phần ảnh giữ lại"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      className="m-auto w-[min(720px,calc(100vw-24px))] rounded-2xl bg-white p-4 text-black backdrop:bg-black/60 sm:p-6"
    >
      <h2 className="text-[18px] font-medium">Chọn phần giữ lại</h2>
      <p className="mt-1 text-[13px] leading-[1.5] text-black/60">
        File là {size.width}×{size.height}, chưa đúng {ratioName} nên phải cắt
        bớt. Kéo khung để chọn phần muốn giữ. Đẹp nhất là xuất lại đúng{" "}
        {ratioName} từ file gốc.
      </p>
      <div className="mt-4 grid place-items-center">
        <div
          ref={area}
          className="relative max-h-[52dvh] max-w-full cursor-grab touch-none overflow-hidden rounded-lg select-none active:cursor-grabbing"
          style={{
            aspectRatio: `${size.width}/${size.height}`,
            width: `min(100%, calc(52dvh * ${size.width / size.height}))`,
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { from: wide ? e.clientX : e.clientY, at };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            const r = area.current?.getBoundingClientRect();
            if (!d || !r) return;
            const room = (wide ? r.width : r.height) * (1 - part);
            const by = (wide ? e.clientX : e.clientY) - d.from;
            setAt(Math.min(1, Math.max(0, d.at + by / room)));
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          {file.type.startsWith("video/") ? (
            <video
              ref={media}
              muted
              playsInline
              autoPlay
              loop
              className="size-full"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- a file still on this device
            <img ref={media} alt="" draggable={false} className="size-full" />
          )}
          <div
            className="pointer-events-none absolute inset-0 shadow-[0_0_0_9999px_rgb(20_22_26/0.62)] outline-2 -outline-offset-2 outline-white"
            style={frame}
          />
        </div>
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={at}
        onChange={(e) => setAt(+e.target.value)}
        aria-label="Vị trí khung"
        className="mt-4 w-full accent-[#14161a]"
      />
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button type="button" className={quiet} onClick={onCancel}>
          Huỷ
        </button>
        {onWhole && (
          <button type="button" className={quiet} onClick={onWhole}>
            Giữ trọn trên nền màu
          </button>
        )}
        <button
          type="button"
          className={primary}
          onClick={() => onDone(wide ? { x: at, y: 0.5 } : { x: 0.5, y: at })}
        >
          Dùng phần này
        </button>
      </div>
    </dialog>
  );
}
