"use client";

import { useRef, useState } from "react";
import type { PageKey, PageMeta, Settings, Tag } from "@/lib/settings";
import { GUIDES } from "@/lib/studio/guide";
import { countTags, plain } from "@/lib/tags";
import type { Entry } from "@/lib/work";
import { Rows } from "./about";
import { fileAt, track, uploadIcon, type Files } from "./api";
import { move } from "./gallery";
import { GuideText } from "./guide-text";
import { Picture } from "./picture";
import { Effects, Music } from "./sounds";
import {
  ask,
  bare,
  Icon,
  quiet,
  Section,
  small,
  subtitle,
  Text,
  wrong,
} from "./ui";

const PAGES: [PageKey, string][] = [
  ["all", "All projects"],
  ["about", "About"],
  ["gallery", "Gallery"],
];
// (nothing left behind by a field emptied again: that's no change)
const setPage = (
  pages: Settings["pages"],
  key: PageKey,
  part: PageMeta,
): Settings["pages"] =>
  Object.fromEntries(
    PAGES.flatMap(([k]) => {
      const { title, description } = {
        ...pages?.[k],
        ...(k === key && part),
      };
      return title || description
        ? [
            [
              k,
              { ...(title && { title }), ...(description && { description }) },
            ],
          ]
        : [];
    }),
  );

// What the whole site shares: its title, icon and link preview, the links, and
// the tags of the search.
export function SettingsEditor({
  settings: s,
  projects,
  files,
  onChange,
  onTag,
}: {
  settings: Settings;
  projects: Entry[];
  files: Files;
  onChange: (
    part: Partial<Settings> | ((now: Settings) => Partial<Settings>),
    files?: Files,
  ) => void;
  /** Renames a tag everywhere, or (to nothing) takes it away. */
  onTag: (from: string, to?: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <Section title="Tiêu đề và mô tả chung">
        <div className="grid gap-5 md:grid-cols-2">
          <Text
            label="Title"
            need
            max={60}
            value={s.title}
            warn={!s.title.trim() && "Chưa có title"}
            onChange={(title) => onChange({ title })}
          />
          <Text
            label="Tên sau tên dự án"
            need
            value={s.name}
            onChange={(name) => onChange({ name })}
            count={`${projects[0]?.name || "Dự án"} - ${s.name}`}
          />
          <div className="md:col-span-2">
            <Text
              label="Mô tả"
              need
              max={160}
              rows={2}
              value={s.description}
              onChange={(description) => onChange({ description })}
            />
          </div>
        </div>
      </Section>
      <Section title="Tiêu đề và mô tả từng trang">
        {PAGES.map(([key, name]) => (
          <div key={key} className="flex flex-col gap-3">
            <h3 className={subtitle}>{name}</h3>
            <div className="grid gap-5 md:grid-cols-[1fr_1.7fr]">
              <Text
                label="Title"
                name={`Title của ${name}`}
                max={60}
                rows={2}
                placeholder={s.title}
                value={s.pages?.[key]?.title}
                onChange={(title) =>
                  onChange({ pages: setPage(s.pages, key, { title }) })
                }
              />
              <Text
                label="Mô tả"
                name={`Mô tả của ${name}`}
                max={160}
                rows={2}
                placeholder={s.description}
                value={s.pages?.[key]?.description}
                onChange={(description) =>
                  onChange({ pages: setPage(s.pages, key, { description }) })
                }
              />
            </div>
          </div>
        ))}
      </Section>
      <div className="grid gap-3 lg:grid-cols-[1fr_1.7fr]">
        <Section title="Favicon">
          <Favicon icon={s.icon} files={files} onChange={onChange} />
        </Section>
        <Section title="Ảnh khi gửi link (Open Graph)">
          <Picture
            slot="share"
            slug="site"
            wide
            img={s.og}
            files={files}
            ratioName="1200:630"
            onChange={(og, added) => onChange({ og }, added)}
          />
        </Section>
      </div>
      <Section title="Link chung">
        <div className="grid gap-5 md:grid-cols-2">
          <Text
            label="Email"
            need
            value={s.email}
            warn={
              !/^[^\s@"<>]+@[^\s@"<>]+\.[a-z]+$/i.test(s.email) &&
              "Email chưa đúng"
            }
            onChange={(v) => onChange({ email: v.trim() })}
          />
          <Text
            label="Số điện thoại"
            need
            value={s.phone}
            warn={
              !/^[+\d][\d\s().-]+$/.test(s.phone.trim()) &&
              "Số điện thoại chỉ gồm số"
            }
            onChange={(phone) => onChange({ phone })}
          />
        </div>
        <h3 className={subtitle}>Social media</h3>
        <Rows
          rows={s.socials}
          labels={["Tên", "Link"]}
          many={4}
          onChange={(r) => onChange({ socials: r as Settings["socials"] })}
        />
      </Section>
      <Section title="Nhạc nền">
        <Music sound={s.sound} files={files} onChange={onChange} />
      </Section>
      <Section title="Hiệu ứng âm thanh">
        <Effects sound={s.sound} files={files} onChange={onChange} />
      </Section>
      <Section title={`Tag tìm kiếm (${s.tags.length})`}>
        <TagList
          tags={s.tags}
          projects={projects}
          onChange={(tags) => onChange({ tags })}
          onTag={onTag}
        />
      </Section>
    </div>
  );
}

function TagList({
  tags,
  projects,
  onChange,
  onTag,
}: {
  tags: Tag[];
  projects: Entry[];
  onChange: (tags: Tag[]) => void;
  onTag: (from: string, to?: string) => void;
}) {
  const [held, setHeld] = useState<number | null>(null);
  const [fresh, setFresh] = useState("");
  const [error, setError] = useState("");
  const tidy = (v: string) => v.trim().replace(/\s+/g, " ");
  const taken = (name: string, but?: string) =>
    tags.some((t) => t.name !== but && plain(t.name) === plain(name));
  const add = () => {
    const name = tidy(fresh);
    if (!name) return;
    if (taken(name)) return setError(`Đã có tag “${name}”.`);
    setError("");
    setFresh("");
    onChange([...tags, { name }]);
  };
  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-4">
        {countTags(tags, projects).map(({ name, said, n }, i) => (
          <li
            key={name}
            draggable
            onDragStart={(e) => {
              // (a drag in a field selects its text)
              if (document.activeElement instanceof HTMLInputElement)
                return e.preventDefault();
              setHeld(i);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragEnd={() => setHeld(null)}
            onDragOver={(e) => held !== null && e.preventDefault()}
            onDrop={(e) => {
              if (held === null) return;
              e.preventDefault();
              onChange(move(tags, held, i));
              setHeld(null);
            }}
            className={`flex items-center justify-end gap-1 max-sm:flex-wrap ${held === i ? "opacity-40" : ""}`}
          >
            <div className="grid min-w-0 flex-1 max-sm:basis-full gap-3 sm:grid-cols-2">
              {/* Taken over when it's done, not letter by letter */}
              <Text
                label="Tag"
                name={`Tên tag ${name}`}
                input={{
                  defaultValue: name,
                  maxLength: 30,
                  onKeyDown: (e) => {
                    if (e.key === "Enter" && !e.nativeEvent.isComposing)
                      e.currentTarget.blur();
                  },
                  onBlur: (e) => {
                    const to = tidy(e.target.value);
                    if (to === name) return;
                    if (!to || taken(to, name)) {
                      e.target.value = name;
                      return setError(to ? `Đã có tag “${to}”.` : "");
                    }
                    setError("");
                    onTag(name, to);
                  },
                }}
              />
              <Text
                label="I want to see…"
                name={`Chữ sau “I want to see” của ${name}`}
                placeholder={name}
                input={{ maxLength: 40 }}
                value={said}
                onChange={(v) =>
                  onChange(
                    tags.map((t, k) => (k === i ? { ...t, said: v } : t)),
                  )
                }
              />
            </div>
            <span
              className={`${small} w-6 shrink-0 text-center tabular-nums`}
              title={`${n} dự án`}
            >
              {n}
              <span className="sr-only"> dự án</span>
            </span>
            <button
              type="button"
              className={bare}
              aria-label={`Đưa ${name} lên`}
              disabled={!i}
              onClick={() => onChange(move(tags, i, i - 1))}
            >
              <Icon name="up" />
            </button>
            <button
              type="button"
              className={bare}
              aria-label={`Đưa ${name} xuống`}
              disabled={i === tags.length - 1}
              onClick={() => onChange(move(tags, i, i + 1))}
            >
              <Icon name="down" />
            </button>
            <button
              type="button"
              className={bare}
              aria-label={`Xoá tag ${name}`}
              onClick={async () => {
                if (
                  !n ||
                  (await ask({
                    title: `Xoá tag “${name}”?`,
                    text: `Tag sẽ được gỡ khỏi ${n} dự án.`,
                    action: "Xoá",
                  }))
                )
                  onTag(name);
              }}
            >
              <Icon name="x" />
            </button>
          </li>
        ))}
      </ol>
      {error && (
        <p role="alert" className={wrong}>
          {error}
        </p>
      )}
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <Text
          label="Tag mới"
          className="w-52"
          input={{ maxLength: 30 }}
          value={fresh}
          onChange={setFresh}
        />
        <button type="submit" className={quiet} disabled={!fresh.trim()}>
          <Icon name="plus" /> Thêm tag
        </button>
      </form>
    </div>
  );
}

function Favicon({
  icon,
  files,
  onChange,
}: {
  icon: Settings["icon"];
  files: Files;
  onChange: (part: Partial<Settings>, files?: Files) => void;
}) {
  const pick = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const src = fileAt(icon.main, files);
  const take = async (file?: File) => {
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      const made = await uploadIcon(file);
      onChange({ icon: made.icon }, made.files);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        {/* On a light tab and, as the device's theme has it, a dark one */}
        {["light", "dark"].map((scheme) => (
          <span
            key={scheme}
            style={{ colorScheme: scheme }}
            className={`grid size-20 place-items-center rounded-xl ${scheme === "dark" ? "bg-[#202124]" : "bg-[#ededed]"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- may not be on the site yet */}
            <img src={src} alt="" className="size-10 object-contain" />
          </span>
        ))}
      </div>
      <button
        type="button"
        className={`${quiet} self-start`}
        disabled={busy}
        onClick={() => pick.current?.click()}
      >
        {busy ? "Đang tải lên…" : "Thay favicon"}
      </button>
      <input
        ref={pick}
        type="file"
        hidden
        data-slot="icon"
        accept={GUIDES.icon.accept}
        onChange={(e) => {
          void track(take(e.target.files?.[0]));
          e.target.value = "";
        }}
      />
      {error && (
        <p role="alert" className={wrong}>
          {error}
        </p>
      )}
      <GuideText slot="icon" />
    </div>
  );
}
