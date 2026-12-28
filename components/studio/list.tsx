"use client";

import { useState } from "react";
import { missing } from "@/lib/studio/guide";
import { showing, type Files, type Item } from "./api";
import { move } from "./gallery";
import { clash, useTones } from "./tone";
import { bare, Icon, wrong } from "./ui";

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
  const live = items.filter(({ p }) => !!p.cover.desktop);
  const url = (i: Item) =>
    i.p.cover.desktop ? showing(i.p.cover.desktop.src, files, 256) : "";
  const tones = useTones(items.map(url));
  const row = live.map((i) => tones[url(i)] ?? null);
  const go = (from: number, to: number) => onOrder(move(items, from, to));

  return (
    <>
      <ol className="flex flex-col gap-2">
        {items.map((item, i) => {
          const { p, id } = item;
          const name = p.name || "Dự án chưa có tên";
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
              className={`flex items-center gap-2 rounded-xl bg-(--md-lowest) p-2 sm:gap-3 ${held === i ? "opacity-40" : ""}`}
            >
              <button
                type="button"
                data-open={id}
                onClick={() => onOpen(id)}
                className="m3-state flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left sm:gap-4"
              >
                <span
                  className="aspect-4/3 w-20 shrink-0 overflow-hidden rounded-lg bg-(--md-container) sm:w-28"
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
                  <span className="truncate text-[16px] leading-6 tracking-[0.5px]">
                    {name}
                  </span>
                  <span className="truncate text-[14px] leading-5 tracking-[0.25px] text-(--md-on-surface-variant)">
                    {[
                      p.year,
                      p.services[0],
                      `${p.gallery.length} mục`,
                      p.cover.video && "có video",
                      tone &&
                        (tone.light < 0.35
                          ? "cover đậm"
                          : tone.light > 0.65
                            ? "cover nhạt"
                            : "cover vừa"),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  <span
                    className={`${wrong} flex flex-wrap gap-x-3 empty:hidden`}
                  >
                    {changed.has(id) && <span>Vừa sửa</span>}
                    {!!lacks.length && <span>Thiếu {lacks.join(", ")}</span>}
                    {note && <span>{note}</span>}
                  </span>
                </span>
              </button>
              <label className="relative shrink-0">
                <span className="sr-only">Vị trí của {name}</span>
                <select
                  value={i}
                  onChange={(e) => go(i, +e.target.value)}
                  className="h-10 cursor-pointer appearance-none rounded-lg border border-(--md-outline-variant) bg-transparent pr-9 pl-3 text-[14px] font-medium tabular-nums focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--md-secondary)"
                >
                  {items.map((_, k) => (
                    <option key={k} value={k}>
                      {k + 1}
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute top-2.5 right-2 text-(--md-on-surface-variant)">
                  <Icon name="chevron" />
                </span>
              </label>
              <span className="hidden sm:flex">
                <button
                  type="button"
                  className={bare}
                  disabled={!i}
                  aria-label={`Đưa ${name} lên`}
                  onClick={() => go(i, i - 1)}
                >
                  <Icon name="up" />
                </button>
                <button
                  type="button"
                  className={bare}
                  disabled={i === items.length - 1}
                  aria-label={`Đưa ${name} xuống`}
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
