"use client";

import { missing, INTRO_MAX, SHORT_MAX } from "@/lib/studio/guide";
import { slugify } from "@/lib/slug";
import type { Entry } from "@/lib/work";
import type { Block, Files } from "./api";
import { Covers } from "./covers";
import { Gallery, move } from "./gallery";
import { bare, button, Field, Icon, quiet, Section, Text, Tick } from "./ui";

export const box =
  "w-full rounded-lg border border-black/10 bg-white px-3 py-2.5 text-[16px] leading-[1.45] sm:text-[14px] outline-none focus:border-black/40";

export function Editor({
  p,
  was,
  files,
  blocks,
  onChange,
  onRemove,
}: {
  p: Entry;
  was?: string; // its name on the site
  files: Files;
  blocks: Block[];
  onChange: (patch: (p: Entry) => Entry, files?: Files) => void;
  onRemove: () => void;
}) {
  const slug = slugify(p.name);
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
        <p className="rounded-2xl bg-[#ffe9df] px-4 py-3 text-[14px] leading-[1.5] sm:px-6">
          Còn thiếu: {lacks.join(", ")}. Đủ rồi mới đăng được.
        </p>
      )}

      <Section title="Thông tin">
        <div className="grid gap-5 md:grid-cols-2">
          <Text
            label="Tên dự án"
            need
            value={p.name}
            onChange={(name) => set({ name })}
            warn={
              !!was &&
              slugify(was) !== slug &&
              `Địa chỉ đổi từ /${slugify(was)} sang /${slug || "…"}: link đã gửi trước đây sẽ hỏng.`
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
          <Field label="Năm" need>
            {(id) => (
              <input
                id={id}
                inputMode="numeric"
                value={p.year ?? ""}
                onChange={(e) =>
                  set({
                    year:
                      +e.target.value.replace(/\D/g, "").slice(0, 4) ||
                      undefined,
                  })
                }
                className={box}
              />
            )}
          </Field>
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
        </div>
      </Section>

      <Covers p={p} slug={slug} files={files} onChange={onChange} />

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
              <li key={i} className="flex flex-col gap-2">
                <div className="flex items-center gap-1">
                  <input
                    aria-label={`Nhãn ${i + 1}`}
                    placeholder="Nhãn, ví dụ Designer"
                    list="labels"
                    maxLength={40}
                    value={label}
                    onChange={(e) => put([e.target.value, names])}
                    className={`${box} font-medium`}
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
                    onClick={() =>
                      setCredits(credits.filter((_, k) => k !== i))
                    }
                  >
                    <Icon name="x" />
                  </button>
                </div>
                <textarea
                  aria-label={`Tên của ${label || `nhãn ${i + 1}`}`}
                  placeholder={"Mỗi dòng một tên"}
                  rows={3}
                  value={names}
                  onChange={(e) => put([label, e.target.value])}
                  className={`${box}`}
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
              <input
                aria-label="Tên link"
                placeholder="Website"
                value={label}
                className={`${box} max-w-40`}
                onChange={(e) =>
                  setDemo(
                    demo.map((d, k) => (k === i ? [e.target.value, d[1]] : d)),
                  )
                }
              />
              <input
                aria-label="Địa chỉ link"
                placeholder="https://"
                inputMode="url"
                value={url}
                className={box}
                onChange={(e) =>
                  setDemo(
                    demo.map((d, k) =>
                      k === i ? [d[0], e.target.value.trim()] : d,
                    ),
                  )
                }
              />
              <button
                type="button"
                className={bare}
                aria-label="Gỡ link"
                onClick={() => setDemo(demo.filter((_, k) => k !== i))}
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
            <Field label="Màu ở thanh dự án">
              {(id) => (
                <Colour
                  id={id}
                  value={p.tint}
                  onChange={(tint) => set({ tint })}
                />
              )}
            </Field>
            <div className="flex flex-col gap-3">
              <Tick
                label="Cover là logo trên nền một màu"
                checked={!!p.flat}
                onChange={(on) => set({ flat: on ? p.tint : undefined })}
              />
              {p.flat && (
                <Colour
                  id="flat"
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
        slug={slug}
        files={files}
        blocks={blocks}
        onChange={onChange}
      />

      <button
        type="button"
        onClick={onRemove}
        className={`${button} self-start bg-[#d92d20] text-white hover:bg-[#b42318]`}
      >
        Xoá dự án này
      </button>
    </div>
  );
}

function Colour({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const good = /^#[0-9a-f]{6}$/i.test(value);
  return (
    <div className="flex items-center gap-2">
      <input
        type="color"
        aria-label="Chọn màu"
        value={good ? value : "#868686"}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-14 shrink-0 cursor-pointer rounded-lg border border-black/10 bg-white p-1"
      />
      <input
        id={id}
        aria-label="Mã màu"
        aria-invalid={!good}
        value={value}
        maxLength={7}
        onChange={(e) => onChange(e.target.value.trim())}
        className={`${box} max-w-32 tabular-nums ${good ? "" : "border-[#b3361a]"}`}
      />
    </div>
  );
}
