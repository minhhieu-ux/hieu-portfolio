"use client";

import type { About } from "@/lib/about";
import type { Files } from "./api";
import { useEffect, useRef } from "react";
import { insert, move } from "./gallery";
import { Picture } from "./picture";
import {
  badLink,
  bare,
  Icon,
  quiet,
  removed,
  Section,
  Text,
  wrong,
} from "./ui";

const red = "font-medium text-(--md-error)";

// The words of the About page. Every line of a text is a line on wide
// screens, where nothing wraps or scrolls: too long or too many is said here.
export function AboutEditor({
  about,
  files,
  onChange,
}: {
  about: About;
  files: Files;
  onChange: (part: Partial<About>, files?: Files) => void;
}) {
  const lines = (
    key: "headline" | "statement" | "clients" | "capabilities",
    label: string,
    long: number,
    many: number,
  ) => {
    const now = about[key].filter((l) => l.trim());
    const over = now.find((l) => l.length > long);
    return (
      <Text
        label={label}
        rows={Math.min(Math.max(3, about[key].length + 1), 10)}
        value={about[key].join("\n")}
        onChange={(v) => onChange({ [key]: v.split("\n") })}
        count={
          <>
            <span className={now.length > many ? red : ""}>
              {now.length}/{many} dòng
            </span>
            {" · "}
            <span className={over ? red : ""}>
              dài nhất {Math.max(0, ...now.map((l) => l.length))}/{long}
            </span>
          </>
        }
        warn={
          (over &&
            `Dòng “${over.slice(0, 24)}…” dài ${over.length} ký tự, nên dưới ${long} để không tràn trên desktop.`) ||
          (now.length > many &&
            `${now.length} dòng, nên tối đa ${many}: trang About trên desktop vừa đúng một màn hình.`)
        }
      />
    );
  };
  return (
    <div className="flex flex-col gap-3">
      <Section title="Ảnh chân dung">
        <Picture
          slot="portrait"
          slug="portrait"
          img={about.portrait}
          files={files}
          ratioName="210:242"
          onChange={(portrait, added) => onChange({ portrait }, added)}
        />
      </Section>
      <Section title="Lời giới thiệu">
        <div className="grid gap-5 md:grid-cols-2">
          {lines("headline", "Câu mở đầu (chữ lớn)", 38, 3)}
          {lines("statement", "Câu bên phải", 30, 3)}
        </div>
      </Section>
      <Section title="Khách hàng và năng lực">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-5">
            {lines("clients", "Clients & collaborations", 41, 5)}
            <Text
              label="Chữ xám ở cuối"
              value={about.clientsMore}
              onChange={(clientsMore) => onChange({ clientsMore })}
            />
          </div>
          {lines("capabilities", "Capabilities", 34, 9)}
        </div>
      </Section>
      <Section title="Experience">
        <Rows
          rows={about.experience}
          labels={["Công ty", "Năm", "Link"]}
          many={5}
          onChange={(r) =>
            onChange({ experience: r as unknown as About["experience"] })
          }
        />
      </Section>
    </div>
  );
}

export function Rows({
  rows,
  labels,
  many,
  onChange,
}: {
  rows: (string | undefined)[][];
  labels: string[];
  many: number;
  onChange: (rows: string[][]) => void;
}) {
  const all = rows.map((r) => labels.map((_, k) => r[k] ?? ""));
  const now = useRef(all); // (for an undo, after more has been typed)
  useEffect(() => void (now.current = all));
  return (
    <>
      <ul className="flex flex-col gap-4">
        {all.map((row, i) => (
          <li
            key={i}
            className="flex items-center justify-end gap-1 max-sm:flex-wrap"
          >
            <div
              className={`grid min-w-0 flex-1 max-sm:basis-full gap-3 ${labels.length > 2 ? "sm:grid-cols-[1fr_120px_1.6fr]" : "sm:grid-cols-[1fr_2fr]"}`}
            >
              {row.map((v, k) => (
                <Text
                  key={k}
                  label={labels[k]}
                  name={`${labels[k]} ${i + 1}`}
                  value={v}
                  warn={labels[k] === "Link" && badLink(v)}
                  onChange={(to) =>
                    onChange(
                      all.map((r, n) =>
                        n === i ? r.map((c, m) => (m === k ? to : c)) : r,
                      ),
                    )
                  }
                />
              ))}
            </div>
            <button
              type="button"
              className={bare}
              aria-label={`Đưa dòng ${i + 1} lên`}
              disabled={!i}
              onClick={() => onChange(move(all, i, i - 1))}
            >
              <Icon name="up" />
            </button>
            <button
              type="button"
              className={bare}
              aria-label={`Đưa dòng ${i + 1} xuống`}
              disabled={i === all.length - 1}
              onClick={() => onChange(move(all, i, i + 1))}
            >
              <Icon name="down" />
            </button>
            <button
              type="button"
              className={bare}
              aria-label={`Gỡ dòng ${i + 1}`}
              onClick={() => {
                onChange(all.filter((_, n) => n !== i));
                if (row.some(Boolean))
                  removed(`Đã gỡ “${row[0] || `dòng ${i + 1}`}”`, () =>
                    onChange(insert(now.current, i, row)),
                  );
              }}
            >
              <Icon name="x" />
            </button>
          </li>
        ))}
      </ul>
      {all.length > many && (
        <p className={wrong}>
          Nên tối đa {many} dòng: trang About trên desktop vừa đúng một màn
          hình.
        </p>
      )}
      <button
        type="button"
        className={`${quiet} self-start`}
        onClick={() => onChange([...all, labels.map(() => "")])}
      >
        <Icon name="plus" /> Thêm dòng
      </button>
    </>
  );
}
