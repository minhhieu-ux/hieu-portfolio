"use client";

import { useEffect, useRef } from "react";

// Phones and tablets: the falling blocks' controls, a row of raised buttons
// under the well (the field itself takes no touches): ↓ (speeds the piece up
// while held), turn, ← → (step once, then run on while held).
// The game leaves PAD_H free at the card's foot for it (blocks.tsx).

export const PAD_H = 76; // CSS px: the buttons (60) and 16 under them

const HOLD = 220; // ms held before ← → run on
const REPEAT = 70; // ms between steps then

const KEYS = [
  // (down at the left end; left and right side by side at the right end)
  { code: "ArrowDown", label: "Down faster", d: "m5 9.5 7 7 7-7" },
  {
    code: "Turn",
    label: "Turn",
    d: "M19 12a7 7 0 1 1-2.05-4.95L19 9.1M19 4.6v4.5h-4.5",
  },
  { code: "ArrowLeft", label: "Move left", d: "M14.5 5 7.5 12l7 7" },
  { code: "ArrowRight", label: "Move right", d: "m9.5 5 7 7-7 7" },
] as const;

export function GamePad({
  onKey,
}: {
  /** "Turn", or an arrow key's code, pressed or let go. */
  onKey: (code: string, down: boolean) => void;
}) {
  const timer = useRef(0);
  const held = useRef("");

  const release = () => {
    window.clearTimeout(timer.current);
    if (held.current) onKey(held.current, false);
    held.current = "";
  };
  const press = (code: string) => {
    release();
    held.current = code;
    onKey(code, true);
    if (code !== "ArrowLeft" && code !== "ArrowRight") return;
    const again = () => {
      onKey(code, true);
      timer.current = window.setTimeout(again, REPEAT);
    };
    timer.current = window.setTimeout(again, HOLD);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <div
      role="group"
      aria-label="Controls"
      className="absolute inset-x-4 bottom-4 z-10 mx-auto grid h-15 max-w-[480px] grid-cols-4 gap-2 lg:hidden"
    >
      {KEYS.map((k) => (
        <button
          key={k.code}
          type="button"
          data-quiet
          aria-label={k.label}
          onPointerDown={(e) => {
            if (e.button) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            press(k.code);
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onLostPointerCapture={release}
          onContextMenu={(e) => e.preventDefault()}
          onClick={(e) => {
            if (e.detail) return; // the finger's own press did it already
            press(k.code); // keyboard or screen reader: one step
            release();
          }}
          className="neu grid touch-none place-items-center text-black transition-shadow duration-150 select-none [-webkit-touch-callout:none] data-press:text-accent data-press:shadow-neu-pressed"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
            <path
              d={k.d}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      ))}
    </div>
  );
}
