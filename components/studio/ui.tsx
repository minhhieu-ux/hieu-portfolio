"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { FILLED, ICONS } from "./icons";

// The studio's parts, in Material 3 (m3.css).
export const card = "rounded-xl bg-(--md-lowest) p-4 sm:p-6";
const button = "m3-button m3-state";
export const primary = `${button} m3-filled`;
export const quiet = `${button} m3-tonal`;
export const danger = `${button} m3-danger`;
export const plainButton = `${button} m3-text`;
export const bare = "m3-icon m3-state";
export const chip = "m3-chip m3-state";
/** In the corner of a picture. */
export const remove =
  "m3-icon m3-state absolute! top-2 right-2 bg-(--md-high) shadow-[0_1px_3px_rgb(0_0_0/0.3)]";
/** Said when something's wrong. */
export const wrong = "text-[12px] leading-4 tracking-[0.4px] text-(--md-error)";
export const small =
  "text-[12px] leading-4 tracking-[0.4px] text-(--md-on-surface-variant)";
export const subtitle = "text-[16px] leading-6 font-medium tracking-[0.15px]";
/** On a picture: what it is. */
export const badge =
  "pointer-events-none absolute top-2 left-2 rounded-md bg-(--md-high) px-2 py-1 text-[11px] leading-4 font-medium tracking-[0.5px]";

export const badLink = (v?: string) =>
  !!v?.trim() &&
  !/^https?:\/\/[^\s"<>]+$/.test(v.trim()) &&
  "Cần bắt đầu bằng https://";

/** Beside the label of what a project can't go without. */
export const Star = () => (
  <span className="text-(--md-error)">
    <span aria-hidden> *</span>
    <span className="sr-only"> (bắt buộc)</span>
  </span>
);

export function Text({
  value,
  onChange,
  rows,
  max,
  label,
  name,
  need,
  bad,
  warn,
  count,
  placeholder,
  className = "",
  input,
}: {
  value?: string;
  onChange?: (v: string) => void;
  rows?: number;
  max?: number; // counted, not enforced
  label: string;
  name?: string; // for screen readers, where the label alone isn't enough
  need?: boolean;
  bad?: boolean;
  warn?: string | false;
  count?: ReactNode; // in place of the letters over max
  placeholder?: string;
  className?: string;
  input?: InputHTMLAttributes<HTMLInputElement>;
}) {
  const id = useId();
  const n = (value ?? "").length;
  const all = {
    id,
    "aria-label": name,
    "aria-invalid": bad || undefined,
    "aria-describedby": warn ? `${id}-warn` : undefined,
    placeholder: placeholder ?? " ",
    ...(onChange && {
      value: value ?? "",
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => onChange(e.target.value),
    }),
  };
  const right =
    count ??
    (max && (
      <span className={n > max ? "font-medium text-(--md-error)" : ""}>
        {n}/{max}
      </span>
    ));
  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <div
        className="m3-box"
        data-hint={placeholder ? "" : undefined}
        data-bad={bad || warn ? "" : undefined}
      >
        {rows ? (
          <textarea rows={rows} {...all} />
        ) : (
          <input {...all} {...input} />
        )}
        <label htmlFor={id}>
          {label}
          {need && <Star />}
        </label>
        {right && <span className="m3-count">{right}</span>}
      </div>
      {warn && (
        <p id={`${id}-warn`} className={`${wrong} px-4`}>
          {warn}
        </p>
      )}
    </div>
  );
}

export function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div className="m3-box max-w-sm">
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="cursor-pointer appearance-none truncate pr-12!"
      >
        {children}
      </select>
      <label htmlFor={id}>{label}</label>
      <span className="pointer-events-none absolute top-4 right-3 text-(--md-on-surface-variant)">
        <Icon name="chevron" size={24} />
      </span>
    </div>
  );
}

export function Tick({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <span className="text-[16px] leading-6 tracking-[0.5px]">{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="m3-switch"
      />
    </label>
  );
}

/** A picture's own switch: its parallax on the site. */
export function Parallax({
  on,
  of,
  onChange,
}: {
  on: boolean;
  of: number; // its place, for screen readers
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center justify-between gap-3 px-2 text-[14px] leading-5 font-medium">
      Parallax
      <input
        type="checkbox"
        role="switch"
        aria-label={`Parallax ảnh ${of}`}
        checked={on}
        onChange={(e) => onChange(e.target.checked)}
        className="m3-switch"
      />
    </label>
  );
}

export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className={`${card} flex flex-col gap-6`}>
      <h2 className="text-[22px] leading-7">{title}</h2>
      {children}
    </section>
  );
}

export function Icon({
  name,
  size = 20,
  filled,
}: {
  name: keyof typeof ICONS;
  size?: number;
  filled?: boolean;
}) {
  return (
    <svg
      viewBox="0 -960 960 960"
      width={size}
      height={size}
      fill="currentColor"
      className="shrink-0"
      aria-hidden
    >
      <path d={(filled && FILLED[name]) || ICONS[name]} />
    </svg>
  );
}

// Light or dark: the device's, till one is chosen here.
const THEME = "studio-theme";
const dark = () => matchMedia("(prefers-color-scheme: dark)");
const chosen = () => {
  try {
    const t = localStorage.getItem(THEME);
    return t === "light" || t === "dark" ? t : undefined;
  } catch {}
};
const themeChange = (tell: () => void) => {
  const q = dark();
  q.addEventListener("change", tell);
  window.addEventListener("storage", tell);
  return () => {
    q.removeEventListener("change", tell);
    window.removeEventListener("storage", tell);
  };
};
export const useTheme = () =>
  useSyncExternalStore(themeChange, chosen, () => undefined);

export function ThemeButton() {
  const on = useSyncExternalStore(
    themeChange,
    () => (chosen() ?? (dark().matches ? "dark" : "light")) === "dark",
    () => false,
  );
  return (
    <button
      type="button"
      className={bare}
      aria-label={on ? "Chuyển sang nền sáng" : "Chuyển sang nền tối"}
      title={on ? "Nền sáng" : "Nền tối"}
      onClick={() => {
        try {
          localStorage.setItem(THEME, on ? "light" : "dark");
        } catch {}
        window.dispatchEvent(new Event("storage"));
      }}
    >
      <Icon name={on ? "sun" : "moon"} size={24} />
    </button>
  );
}

// "Taken away": for a while, a way back.
type Gone = { text: string; undo: () => void; n: number };
let tell: ((g: Gone | null) => void) | null = null;
let count = 0;
export const removed = (text: string, undo: () => void) =>
  tell?.({ text, undo, n: ++count });

/** The offer to undo goes: what was removed may be gone for good now. */
export const settled = () => tell?.(null);

export function Snack() {
  const [gone, setGone] = useState<Gone | null>(null);
  useEffect(() => {
    tell = setGone;
    return () => {
      tell = null;
    };
  }, []);
  useEffect(() => {
    if (!gone) return;
    const t = setTimeout(() => setGone(null), 8000);
    return () => clearTimeout(t);
  }, [gone]);
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-20 z-20 flex justify-center md:bottom-6"
    >
      {gone && (
        <div key={gone.n} className="m3-snack">
          <span className="mr-2 min-w-0 truncate">{gone.text}</span>
          <button
            type="button"
            className={plainButton}
            onClick={() => {
              gone.undo();
              setGone(null);
            }}
          >
            Hoàn tác
          </button>
        </div>
      )}
    </div>
  );
}

// "Are you sure": one dialog for the whole studio, asked from anywhere.
type Question = { title: string; text?: string; action: string };
let put: ((q: Question, answer: (yes: boolean) => void) => void) | null = null;
export const ask = (q: Question) =>
  new Promise<boolean>((answer) => (put ? put(q, answer) : answer(false)));

export function Asking() {
  const box = useRef<HTMLDialogElement>(null);
  const answer = useRef<((yes: boolean) => void) | null>(null);
  const [q, setQ] = useState<Question | null>(null);
  useEffect(() => {
    put = (q, a) => {
      answer.current?.(false);
      answer.current = a;
      setQ(q);
      box.current?.showModal();
    };
    return () => {
      put = null;
    };
  }, []);
  const done = (yes: boolean) => {
    answer.current?.(yes);
    answer.current = null;
    box.current?.close();
  };
  return (
    <dialog
      ref={box}
      aria-label={q?.title}
      onClose={() => done(false)}
      className="m3-dialog w-[min(400px,calc(100vw-48px))]"
    >
      <h2 className="text-[24px] leading-8">{q?.title}</h2>
      {q?.text && (
        <p className="mt-4 text-[14px] leading-5 tracking-[0.25px] text-(--md-on-surface-variant)">
          {q.text}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          className={plainButton}
          onClick={() => done(false)}
        >
          Huỷ
        </button>
        <button type="button" className={danger} onClick={() => done(true)}>
          {q?.action}
        </button>
      </div>
    </dialog>
  );
}
