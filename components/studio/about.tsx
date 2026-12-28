"use client";

import { useRef, useState } from "react";
import type { About } from "@/lib/about";
import { GUIDES } from "@/lib/studio/guide";
import { showing, sizeOf, uploadImage, type Files } from "./api";
import { Crop } from "./crop";
import { box } from "./editor";
import { move } from "./gallery";
import { GuideText } from "./guide-text";
import { bare, Icon, quiet, Section, Text } from "./ui";

const g = GUIDES.portrait;
const FRAME = 210 / 242;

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
    hint: string,
  ) => {
    const now = about[key].filter((l) => l.trim());
    const over = now.find((l) => l.length > long);
    return (
      <Text
        label={label}
        rows={Math.min(Math.max(3, about[key].length + 1), 10)}
        value={about[key].join("\n")}
        onChange={(v) => onChange({ [key]: v.split("\n") })}
        hint={hint}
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
        <Portrait about={about} files={files} onChange={onChange} />
      </Section>
      <Section
        title="Lời giới thiệu"
        note="Tiếng Anh. Mỗi dòng ở đây là một dòng trên desktop; điện thoại tự xuống dòng."
      >
        <div className="grid gap-5 md:grid-cols-2">
          {lines(
            "headline",
            "Câu mở đầu (chữ lớn)",
            38,
            3,
            "2–3 dòng. Dòng đầu nên ngắn, dưới 30 ký tự, vì nằm cạnh ảnh chân dung.",
          )}
          {lines(
            "statement",
            "Câu bên phải",
            30,
            3,
            "2–3 dòng, một ý ngắn về cách làm việc.",
          )}
        </div>
      </Section>
      <Section title="Khách hàng và năng lực">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-5">
            {lines(
              "clients",
              "Clients & collaborations",
              41,
              5,
              "Cách nhau bằng dấu phẩy, tự ngắt dòng cho đều.",
            )}
            <Text
              label="Chữ xám ở cuối"
              value={about.clientsMore}
              onChange={(clientsMore) => onChange({ clientsMore })}
              hint="Ví dụ: and more. Để trống thì không hiện."
            />
          </div>
          {lines(
            "capabilities",
            "Capabilities",
            34,
            9,
            "Mỗi dòng một năng lực, viết hoa chữ đầu.",
          )}
        </div>
      </Section>
      <Section title="Experience" note="Mới nhất ở trên. Link không bắt buộc.">
        <Rows
          rows={about.experience}
          labels={["Công ty", "Năm", "Link"]}
          hints={["Bearplus", "2025-26", "https://"]}
          many={5}
          onChange={(r) =>
            onChange({ experience: r as unknown as About["experience"] })
          }
        />
      </Section>
      <Section
        title="Liên hệ"
        note="Email còn hiện ở menu bên trái và nút Say hello trên điện thoại."
      >
        <div className="grid gap-5 md:grid-cols-2">
          <Text
            label="Email"
            value={about.email}
            onChange={(v) => onChange({ email: v.trim() })}
          />
          <Text
            label="Số điện thoại"
            value={about.phone}
            onChange={(phone) => onChange({ phone })}
          />
        </div>
        <h3 className="text-[13px] font-medium">Social media</h3>
        <Rows
          rows={about.socials}
          labels={["Tên", "Link"]}
          hints={["Linkedin", "https://"]}
          many={4}
          onChange={(r) => onChange({ socials: r as About["socials"] })}
        />
      </Section>
    </div>
  );
}

function Rows({
  rows,
  labels,
  hints,
  many,
  onChange,
}: {
  rows: (string | undefined)[][];
  labels: string[];
  hints: string[];
  many: number;
  onChange: (rows: string[][]) => void;
}) {
  const all = rows.map((r) => labels.map((_, k) => r[k] ?? ""));
  return (
    <>
      <ul className="flex flex-col gap-3">
        {all.map((row, i) => (
          <li key={i} className="flex items-center gap-1">
            <div
              className={`grid min-w-0 flex-1 gap-1.5 ${labels.length > 2 ? "sm:grid-cols-[1fr_120px_1.6fr]" : "sm:grid-cols-[1fr_2fr]"}`}
            >
              {row.map((v, k) => (
                <input
                  key={k}
                  aria-label={`${labels[k]} ${i + 1}`}
                  placeholder={hints[k]}
                  value={v}
                  className={box}
                  onChange={(e) =>
                    onChange(
                      all.map((r, n) =>
                        n === i
                          ? r.map((c, m) => (m === k ? e.target.value : c))
                          : r,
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
              aria-label={`Gỡ dòng ${i + 1}`}
              onClick={() => onChange(all.filter((_, n) => n !== i))}
            >
              <Icon name="x" />
            </button>
          </li>
        ))}
      </ul>
      {all.length > many && (
        <p className="text-[12px] font-medium text-[#b3361a]">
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

function Portrait({
  about,
  files,
  onChange,
}: {
  about: About;
  files: Files;
  onChange: (part: Partial<About>, files?: Files) => void;
}) {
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
      const made = await uploadImage(file, "portrait", "portrait", focus);
      const used = Math.min(made.from[0], made.from[1] * FRAME);
      setNote(
        `Trên web: ${made.img.width}×${made.img.height}, ${made.kb} KB.${used < 800 ? " Ảnh gốc nhỏ nên sẽ hơi mềm." : ""}`,
      );
      onChange({ portrait: made.img }, made.files);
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
      if (Math.abs(size.width / size.height - FRAME) > 0.01)
        setCrop({ file, size });
      else await send(file);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <div className="grid gap-6 sm:grid-cols-[180px_1fr]">
      <div className="flex flex-col gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- may not be on the site yet */}
        <img
          src={showing(about.portrait.src, files)}
          alt="Ảnh chân dung đang dùng"
          className="aspect-[210/242] w-full max-w-[180px] rounded-xl bg-black/5 object-cover"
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
          data-slot="portrait"
          accept={g.accept}
          onChange={(e) => {
            void take(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {note && <p className="text-[12px] text-black/60">{note}</p>}
        {error && (
          <p role="alert" className="text-[13px] font-medium text-[#b3361a]">
            {error}
          </p>
        )}
      </div>
      <GuideText slot="portrait" />
      {crop && (
        <Crop
          file={crop.file}
          size={crop.size}
          ratio={FRAME}
          ratioName="210:242"
          onCancel={() => setCrop(null)}
          onDone={(focus) => void send(crop.file, focus)}
        />
      )}
    </div>
  );
}
