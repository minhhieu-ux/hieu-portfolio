"use client";

import { useState } from "react";
import { missing, TEXT } from "@/lib/studio/guide";
import { showing, type Files, type Item } from "./api";
import { move } from "./gallery";
import { clash, useTones } from "./tone";
import { bare, Icon } from "./ui";

export function List({
  items,
  files,
  changed,
  onOpen,
  onOrder,
}: {
  items: Item[];
  files: Files;
  changed: Set<string>;
  onOpen: (id: string) => void;
  onOrder: (items: Item[]) => void;
}) {
  const [held, setHeld] = useState<number | null>(null);
  // Drafts aren't on the site: they don't come between two projects
  const live = items.filter(({ p }) => !p.draft && p.cover.desktop);
  const url = (i: Item) =>
    i.p.cover.desktop ? showing(i.p.cover.desktop.src, files, 256) : "";
  const tones = useTones(items.map(url));
  const row = live.map((i) => tones[url(i)] ?? null);
  const go = (from: number, to: number) => onOrder(move(items, from, to));

  return (
    <>
      <p className="px-1 text-[13px] leading-[1.5] text-black/60">
        {TEXT.order}
      </p>
      <ol className="flex flex-col gap-1.5">
        {items.map((item, i) => {
          const { p, id } = item;
          const lacks = missing(p);
          const at = live.indexOf(item);
          const note = at < 0 ? null : clash(row, at);
          const tone = tones[url(item)];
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
                e.preventDefault();
                if (held !== null) go(held, i);
                setHeld(null);
              }}
              className={`flex items-center gap-2 rounded-2xl bg-white p-2 sm:gap-3 ${held === i ? "opacity-40" : ""}`}
            >
              <button
                type="button"
                onClick={() => onOpen(id)}
                className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-accent sm:gap-4"
              >
                <span
                  className="aspect-4/3 w-20 shrink-0 overflow-hidden rounded-lg bg-black/5 sm:w-28"
                  style={{ backgroundColor: p.flat }}
                >
                  {p.cover.desktop && (
                    // eslint-disable-next-line @next/next/no-img-element -- may not be on the site yet
                    <img
                      src={url(item)}
                      alt=""
                      draggable={false}
                      className="size-full object-cover"
                    />
                  )}
                </span>
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="truncate text-[15px] font-medium group-hover:underline">
                    {p.name || "Dự án chưa có tên"}
                  </span>
                  <span className="truncate text-[12px] text-black/55">
                    {[
                      p.year,
                      p.services[0],
                      `${p.gallery.length} ảnh`,
                      p.cover.mobile && "cover Mobile",
                      p.cover.video && "có video",
                      tone &&
                        (tone.light < 0.35
                          ? "đậm"
                          : tone.light > 0.65
                            ? "nhạt"
                            : "vừa"),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  <span className="flex flex-wrap gap-x-3 text-[12px] font-medium text-[#b3361a] empty:hidden">
                    {changed.has(id) && <span>Vừa sửa</span>}
                    {p.draft && <span>Bản nháp</span>}
                    {!!lacks.length && <span>Thiếu {lacks.join(", ")}</span>}
                    {note && <span>{note}</span>}
                  </span>
                </span>
              </button>
              <label className="shrink-0">
                <span className="sr-only">Vị trí của {p.name}</span>
                <select
                  value={i}
                  onChange={(e) => go(i, +e.target.value)}
                  className="h-9 cursor-pointer rounded-lg bg-black/5 px-2 text-[13px] tabular-nums"
                >
                  {items.map((_, k) => (
                    <option key={k} value={k}>
                      {k + 1}
                    </option>
                  ))}
                </select>
              </label>
              <span className="hidden sm:flex">
                <button
                  type="button"
                  className={bare}
                  disabled={!i}
                  aria-label={`Đưa ${p.name} lên`}
                  onClick={() => go(i, i - 1)}
                >
                  <Icon name="up" />
                </button>
                <button
                  type="button"
                  className={bare}
                  disabled={i === items.length - 1}
                  aria-label={`Đưa ${p.name} xuống`}
                  onClick={() => go(i, i + 1)}
                >
                  <Icon name="down" />
                </button>
              </span>
            </li>
          );
        })}
      </ol>
    </>
  );
}
