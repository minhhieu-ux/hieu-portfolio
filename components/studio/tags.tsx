"use client";

import { useState } from "react";
import { plain } from "@/lib/tags";
import { bare, chip, Icon, small, Star } from "./ui";

// What the search offers as buttons: pick from the tags there are, or add one.
export function Tags({
  value,
  all,
  onNew,
  onChange,
}: {
  value: string[];
  all: string[];
  onNew: (name: string) => void;
  onChange: (tags: string[]) => void;
}) {
  const [text, setText] = useState("");
  const shown = [...all, ...value.filter((t) => !all.includes(t))];
  const add = () => {
    const name = text.trim().replace(/\s+/g, " ");
    if (!name) return;
    // ("mobile app" is the "Mobile App" there already is)
    const there = shown.find((t) => plain(t) === plain(name));
    if (!there) onNew(name);
    const tag = there ?? name;
    if (!value.includes(tag)) onChange([...value, tag]);
    setText("");
  };
  return (
    <fieldset className="min-w-0">
      <legend className={`${small} mb-3`}>
        Tag tìm kiếm
        <Star />
      </legend>
      <div className="flex flex-wrap items-center gap-2">
        {shown.map((t) => {
          const on = value.includes(t);
          return (
            <button
              key={t}
              type="button"
              aria-pressed={on}
              onClick={() =>
                onChange(on ? value.filter((v) => v !== t) : [...value, t])
              }
              className={chip}
            >
              {on && <Icon name="check" size={18} />}
              {t}
            </button>
          );
        })}
        <span className="flex items-center gap-1.5">
          <input
            aria-label="Tag mới"
            placeholder="Tag mới"
            maxLength={30}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
              e.preventDefault();
              add();
            }}
            className="h-8 w-32 rounded-lg border border-(--md-outline-variant) px-4 text-[16px] outline-none placeholder:text-(--md-on-surface-variant) focus:border-2 focus:border-(--md-primary) sm:text-[14px]"
          />
          {text.trim() && (
            <button
              type="button"
              aria-label="Thêm tag"
              className={bare}
              onClick={add}
            >
              <Icon name="plus" />
            </button>
          )}
        </span>
      </div>
    </fieldset>
  );
}
