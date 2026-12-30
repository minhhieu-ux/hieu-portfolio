"use client";

import { missing, INTRO_MAX, SHORT_MAX } from "@/lib/studio/guide";
import { slugify } from "@/lib/slug";
import type { Entry } from "@/lib/work";
import type { Block, Files } from "./api";
import { Covers } from "./covers";
import { Gallery, insert, move } from "./gallery";
import { Tags } from "./tags";
import {
  badLink,
  bare,
  danger,
  Icon,
  quiet,
  removed,
  Section,
  Text,
  Tick,
} from "./ui";

export function Editor({
  p,
  was,
  others,
  files,
  blocks,
  tags,
  onNewTag,
  onChange,
  onRemove,
}: {
  p: Entry;
  was?: string; // its name on the site
  others: string[]; // the other projects' addresses
  files: Files;
  blocks: Block[];
  tags: string[]; // all there are
  onNewTag: (name: string) => void;
  onChange: (patch: (p: Entry) => Entry, files?: Files) => void;
  onRemove: () => void;
}) {
  const slug = slugify(p.name);
  const dir = slug.slice(0, 60) || "new"; // in its files' names
  const set = (part: Partial<Entry>) => onChange((q) => ({ ...q, ...part }));
  const lacks = missing({
    ...p,
    services: p.services.filter((s) => s.trim()),
  });
  const credits = p.credits ?? [];
  const setCredits = (credits: [string, string][]) => set({ credits });
  const demo = p.demo ?? [];
  const setDemo = (d: [string, string][]) => set({ demo: d });
  const role = p.services.find((s) =>
    /\b(designer|developer|director|manager|engineer)\b/i.test(s),
  );

  return (
    <div className="flex flex-col gap-3">
      {!!lacks.length && (
        <p className="rounded-xl bg-(--md-error-container) px-4 py-3 text-[14px] leading-5 text-(--md-on-error-container) sm:px-6">
          Còn thiếu: {lacks.join(", ")}. Đủ rồi mới đăng được.
        </p>
      )}

      {/* (a new project may get its pictures before its name) */}
      <Covers p={p} slug={dir} files={files} onChange={onChange} />

      <Section title="Thông tin">
        <div className="grid gap-5 md:grid-cols-2">
          <Text
            label="Tên dự án"
            need
            value={p.name}
            onChange={(name) => set({ name })}
            max={60}
            warn={
              (!!slug &&
                others.includes(slug) &&
                "Trùng tên với dự án khác.") ||
              (!!was &&
                slugify(was) !== slug &&
                `Địa chỉ đổi từ /${slugify(was)} sang /${slug || "…"}: link đã gửi trước đây sẽ hỏng.`)
            }
          />
          <Text
            label="Mô tả ngắn"
            need
            value={p.short}
            onChange={(short) => set({ short })}
            max={SHORT_MAX}
          />
          <div className="md:col-span-2">
            <Text
              label="Giới thiệu"
              need
              value={p.intro}
              onChange={(intro) => set({ intro })}
              rows={4}
              max={INTRO_MAX}
            />
          </div>
          <Text
            label="Khách hàng"
            value={p.client}
            onChange={(client) => set({ client })}
          />
          <Text
            label="Studio"
            value={p.studio}
            onChange={(studio) => set({ studio })}
          />
          <Text
            label="Năm"
            need
            input={{ inputMode: "numeric" }}
            value={`${p.year ?? ""}`}
            warn={
              !!p.year && (p.year < 1991 || p.year > 2099) && "Năm chưa đúng"
            }
            onChange={(v) =>
              set({ year: +v.replace(/\D/g, "").slice(0, 4) || undefined })
            }
          />
          <Text
            label="Services"
            need
            value={p.services.join("\n")}
            onChange={(v) => set({ services: v.split("\n") })}
            rows={4}
            placeholder="Mỗi dòng một dịch vụ"
            warn={
              role &&
              `“${role}” là chức danh. Ghi việc đã làm, ví dụ Website Design.`
            }
          />
          <div className="md:col-span-2">
            <Tags
              value={p.tags ?? []}
              all={tags}
              onNew={onNewTag}
              onChange={(tags) => set({ tags })}
            />
          </div>
        </div>
      </Section>

      <Section title="Người tham gia">
        <datalist id="labels">
          {[
            "Art Direction",
            "Designer",
            "UX Designer",
            "Developer",
            "Photographer",
            "Copywriter",
            "Project Manager",
            "Lecturer",
            "Others",
          ].map((l) => (
            <option key={l} value={l} />
          ))}
        </datalist>
        <ul className="grid gap-5 md:grid-cols-2">
          {credits.map(([label, names], i) => {
            const put = (row: [string, string]) =>
              setCredits(credits.map((c, k) => (k === i ? row : c)));
            return (
              <li key={i} className="flex flex-col gap-3">
                <div className="flex items-center gap-1">
                  <Text
                    label="Nhãn"
                    name={`Nhãn ${i + 1}`}
                    className="flex-1"
                    input={{ list: "labels", maxLength: 40 }}
                    value={label}
                    onChange={(v) => put([v, names])}
                  />
                  <button
                    type="button"
                    className={bare}
                    aria-label={`Đưa ${label || "mục này"} lên trước`}
                    disabled={!i}
                    onClick={() => setCredits(move(credits, i, i - 1))}
                  >
                    <Icon name="up" />
                  </button>
                  <button
                    type="button"
                    className={bare}
                    aria-label={`Đưa ${label || "mục này"} ra sau`}
                    disabled={i === credits.length - 1}
                    onClick={() => setCredits(move(credits, i, i + 1))}
                  >
                    <Icon name="down" />
                  </button>
                  <button
                    type="button"
                    className={bare}
                    aria-label={`Gỡ ${label || "mục này"}`}
                    onClick={() => {
                      setCredits(credits.filter((_, k) => k !== i));
                      if (label || names)
                        removed(`Đã gỡ “${label || "nhãn"}”`, () =>
                          onChange((q) => ({
                            ...q,
                            credits: insert(q.credits ?? [], i, [label, names]),
                          })),
                        );
                    }}
                  >
                    <Icon name="x" />
                  </button>
                </div>
                <Text
                  label="Tên, mỗi dòng một người"
                  name={`Tên của ${label || `nhãn ${i + 1}`}`}
                  rows={3}
                  value={names}
                  onChange={(v) => put([label, v])}
                />
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          className={`${quiet} self-start`}
          onClick={() => setCredits([...credits, ["", ""]])}
        >
          <Icon name="plus" /> Thêm nhãn
        </button>
      </Section>

      <div className="grid gap-3 md:grid-cols-2">
        <Section title="Link demo">
          {demo.map(([label, url], i) => (
            <div key={i} className="flex items-center gap-2">
              <Text
                label="Tên link"
                className="w-2/5"
                value={label}
                onChange={(v) =>
                  setDemo(demo.map((d, k) => (k === i ? [v, d[1]] : d)))
                }
              />
              <Text
                label="Địa chỉ"
                name="Địa chỉ link"
                className="flex-1"
                input={{ inputMode: "url" }}
                value={url}
                warn={badLink(url)}
                onChange={(v) =>
                  setDemo(demo.map((d, k) => (k === i ? [d[0], v.trim()] : d)))
                }
              />
              <button
                type="button"
                className={bare}
                aria-label="Gỡ link"
                onClick={() => {
                  setDemo(demo.filter((_, k) => k !== i));
                  if (label || url)
                    removed(`Đã gỡ “${label || url}”`, () =>
                      onChange((q) => ({
                        ...q,
                        demo: insert(q.demo ?? [], i, [label, url]),
                      })),
                    );
                }}
              >
                <Icon name="x" />
              </button>
            </div>
          ))}
          <button
            type="button"
            className={`${quiet} self-start`}
            onClick={() => setDemo([...demo, ["", ""]])}
          >
            <Icon name="plus" /> Thêm link
          </button>
        </Section>

        <Section title="Màu">
          <div className="flex flex-col gap-5">
            <Colour
              label="Màu ở thanh dự án"
              value={p.tint}
              onChange={(tint) => set({ tint })}
            />
            <div className="flex flex-col gap-4">
              <Tick
                label="Cover là logo trên nền một màu"
                checked={!!p.flat}
                onChange={(on) => set({ flat: on ? p.tint : undefined })}
              />
              {p.flat && (
                <Colour
                  label="Màu nền"
                  value={p.flat}
                  onChange={(flat) => set({ flat })}
                />
              )}
            </div>
          </div>
        </Section>
      </div>

      <Gallery
        p={p}
        slug={dir}
        files={files}
        blocks={blocks}
        onChange={onChange}
      />

      <button
        type="button"
        onClick={onRemove}
        className={`${danger} self-start`}
      >
        <Icon name="delete" />
        Xoá dự án này
      </button>
    </div>
  );
}

function Colour({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const good = /^#[0-9a-f]{6}$/i.test(value);
  return (
    <div className="flex items-center gap-3">
      <input
        type="color"
        aria-label={`Chọn ${label.toLowerCase()}`}
        value={good ? value : "#868686"}
        onChange={(e) => onChange(e.target.value)}
        className="size-14 shrink-0 cursor-pointer rounded-sm border border-(--md-line) bg-transparent p-1.5"
      />
      <Text
        label={label}
        className="flex-1"
        warn={!good && "Mã màu chưa đúng, ví dụ #fa5620"}
        input={{ maxLength: 7 }}
        value={value}
        onChange={(v) => onChange(v.trim())}
      />
    </div>
  );
}
