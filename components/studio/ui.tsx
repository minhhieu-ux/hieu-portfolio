"use client";

import { useId, type ReactNode } from "react";

// The studio's plain parts: a tool, not a page of the site, so ordinary
// pixels rather than the site's --u.
export const card = "rounded-2xl bg-white p-4 sm:p-6";
export const button =
  "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-[14px] font-medium transition-colors disabled:cursor-default disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
export const primary = `${button} bg-black text-white hover:bg-black/85`;
export const quiet = `${button} bg-black/5 text-black hover:bg-black/10`;
export const bare =
  "grid size-9 cursor-pointer place-items-center rounded-lg text-black/60 hover:bg-black/5 hover:text-black disabled:cursor-default disabled:opacity-25 focus-visible:outline-2 focus-visible:outline-accent";
/** In the corner of a picture. */
export const remove =
  "absolute top-2 right-2 grid size-8 cursor-pointer place-items-center rounded-full bg-white text-black shadow-[0_0_0_1px_rgb(20_22_26/0.1)] hover:bg-black hover:text-white focus-visible:outline-2 focus-visible:outline-accent";
const input =
  "w-full rounded-lg border border-black/10 bg-white px-3 py-2.5 text-[16px] sm:text-[14px] leading-[1.45] text-black outline-none placeholder:text-black/30 focus:border-black/40";

/** Beside the label of what a project can't go without. */
export const Star = () => (
  <span className="text-[#e5281e]">
    <span aria-hidden> *</span>
    <span className="sr-only"> (bắt buộc)</span>
  </span>
);

export function Field({
  label,
  need,
  warn,
  count,
  children,
}: {
  label: string;
  need?: boolean;
  warn?: string | false;
  count?: ReactNode;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium">
          {label}
          {need && <Star />}
        </label>
        <span className="text-[12px] text-black/50 tabular-nums">{count}</span>
      </div>
      {children(id)}
      {warn && (
        <p className="text-[12px] leading-[1.45] font-medium text-[#b3361a]">
          {warn}
        </p>
      )}
    </div>
  );
}

export function Text({
  value,
  onChange,
  rows,
  max,
  label,
  need,
  warn,
  count,
  placeholder,
}: {
  value: string | undefined;
  onChange: (v: string) => void;
  rows?: number;
  max?: number; // counted, not enforced
  label: string;
  need?: boolean;
  warn?: string | false;
  count?: ReactNode; // in place of the letters over max
  placeholder?: string;
}) {
  const n = (value ?? "").length;
  const all = {
    value: value ?? "",
    placeholder,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(e.target.value),
    className: input,
  };
  return (
    <Field
      label={label}
      need={need}
      warn={warn}
      count={
        count ??
        (max && (
          <span className={n > max ? "font-medium text-[#b3361a]" : ""}>
            {n}/{max}
          </span>
        ))
      }
    >
      {(id) =>
        rows ? (
          <textarea id={id} rows={rows} {...all} />
        ) : (
          <input id={id} {...all} />
        )
      }
    </Field>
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
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-4 shrink-0 accent-[#14161a]"
      />
      <span className="text-[13px] font-medium">{label}</span>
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
    <section className={`${card} flex flex-col gap-5`}>
      <h2 className="text-[18px] leading-tight font-medium">{title}</h2>
      {children}
    </section>
  );
}

export function Icon({
  name,
}: {
  name: "up" | "down" | "right" | "x" | "plus" | "back" | "out";
}) {
  const d = {
    up: "M8 13V3M3.5 7.5 8 3l4.5 4.5",
    down: "M8 3v10M3.5 8.5 8 13l4.5-4.5",
    right: "M3 8h10M8.5 3.5 13 8l-4.5 4.5",
    x: "m4 4 8 8m0-8-8 8",
    plus: "M8 3v10M3 8h10",
    back: "M13 8H3m4.5-4.5L3 8l4.5 4.5",
    out: "M5 11 11.5 4.5M6 4.5h5.5V10",
  }[name];
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}
