"use client";

import { useEffect, useRef, useState } from "react";
import { MOTION_OK } from "@/lib/gsap";
import { settings } from "@/lib/settings";
import { countTags, plain } from "@/lib/tags";
import { projects, type Project } from "@/lib/work";

// The search over the foot of All projects, and of Work's list on phones and
// tablets (Figma 110:5986): a glass bar, there on a fade to the page's grey.
// At rest it says what
// can be asked for ("I want to see mobile apps", then websites…). Touched, it
// offers the kinds of work there are, each with how many, so there's nothing
// to type; typing narrows the list as you go, by name, client, kind or year.

// The kinds on offer, as the projects are tagged.
const KINDS = countTags(settings.tags, projects).filter(({ n }) => n > 0);

/** A tag finds the projects that have it, as many as its button says.
 *  Anything else: every word has to be somewhere in the project ("Virical" is
 *  found by "app design"). */
export const matches = (p: Project, query: string) => {
  const q = plain(query.trim());
  const kind = KINDS.find(({ name }) => plain(name) === q);
  if (kind) return p.tags.includes(kind.name);
  const text = plain(
    [p.name, p.client, p.year, p.studio, ...p.services, ...p.tags]
      .filter(Boolean)
      .join(" "),
  );
  return q.split(/\s+/).every((word) => text.includes(word));
};

/** "I want to see" and a kind of work, the next one rolling in every few
 *  seconds (it stays on the first with reduced motion). `still`: out of
 *  sight behind a case study, it waits. */
function Wish({ still }: { still: boolean }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (still || !window.matchMedia(MOTION_OK).matches) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setI((i) => (i + 1) % KINDS.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [still]);
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 flex items-center gap-[0.3em] overflow-clip px-4 lg:pr-[max(18px,calc(var(--u)*18))] lg:pl-[max(20px,calc(var(--u)*20))] font-ui text-[14px] lg:text-[max(14px,calc(var(--u)*14))] leading-[1.3] font-medium whitespace-nowrap text-ink"
    >
      <span className="opacity-50">I want to see</span>
      <span
        key={i}
        className="motion-safe:animate-[word-in_0.6s_cubic-bezier(0.22,1,0.36,1)]"
      >
        {KINDS[i].said || KINDS[i].name}
      </span>
      <svg
        width="18"
        height="18"
        viewBox="0 0 18 18"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        className="ml-auto shrink-0"
      >
        <circle cx="8" cy="8" r="5.5" />
        <path d="m12.2 12.2 3.3 3.3" />
      </svg>
    </span>
  );
}

// An eased ramp (smoothstep), so there's no stop where the eye catches a line.
const FADE = `linear-gradient(to bottom, ${Array.from(
  { length: 13 },
  (_, i) => {
    const t = i / 12;
    const a = t * t * (3 - 2 * t);
    return `rgb(240 240 240 / ${a.toFixed(3)}) ${(t * 88).toFixed(1)}%`;
  },
).join(", ")})`;

// Open, a tap or click anywhere else only closes the search: what's under it
// (a project, a menu item) isn't pressed. The one click that follows is
// stopped before it gets anywhere.
function swallowClick() {
  const stop = (e: Event) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    off();
  };
  const off = () => {
    window.removeEventListener("click", stop, true);
    window.removeEventListener("pointerdown", off, true);
    window.removeEventListener("keydown", off, true);
  };
  window.addEventListener("click", stop, true);
  // It became a scroll or a drag: the next press is its own.
  window.addEventListener("pointerdown", off, true);
  window.addEventListener("keydown", off, true);
}

export function WorkSearch({
  value,
  onChange,
  found,
  still,
}: {
  value: string;
  onChange: (query: string) => void;
  found: number;
  still: boolean; // behind an open case study
}) {
  const input = useRef<HTMLInputElement>(null);
  const [typing, setTyping] = useState(false);

  // The keyboard lies over the page: while it's up, the page is only as tall
  // as what's left (--screen), so the bar sits on it and the list above.
  useEffect(() => {
    const view = window.visualViewport;
    if (!typing || !view) return;
    const root = document.documentElement;
    const fit = () => {
      if (view.scale > 1.01) return; // zoomed in by hand
      root.style.setProperty("--screen", `${view.height}px`);
      window.scrollTo(0, 0); // (iOS pushes the page up to show the bar)
    };
    fit();
    view.addEventListener("resize", fit);
    return () => {
      view.removeEventListener("resize", fit);
      root.style.removeProperty("--screen");
    };
  }, [typing]);

  // A press or a scroll outside closes it.
  useEffect(() => {
    if (!typing) return;
    const outside = (e: Event) =>
      !(e.target as Element).closest?.("[data-search]");
    const press = (e: PointerEvent) => {
      if (!outside(e)) return;
      swallowClick();
      // (a finger may be off to scroll: closed on the way, or as it lifts;
      // iOS keeps the focus on such a tap)
      if (e.pointerType === "mouse") input.current?.blur();
    };
    const away = (e: Event) => {
      if (outside(e)) input.current?.blur();
    };
    window.addEventListener("pointerdown", press);
    window.addEventListener("touchmove", away, { passive: true });
    window.addEventListener("touchend", away, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("touchmove", away);
      window.removeEventListener("touchend", away);
    };
  }, [typing]);

  return (
    <div
      data-raise
      data-search
      // (over a cover on its way out or home, components/all-work.tsx: it fades
      // out and back in there instead of being passed over)
      className="pointer-events-none sticky bottom-0 z-[12] h-0 transition-[opacity,visibility] duration-200 [[data-away]_&]:invisible [[data-away]_&]:opacity-0"
    >
      {/* The fade to the page's grey. No blur, which would show its top edge
          as a line across the pictures (Figma has 2) */}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-16 lg:hidden"
        style={{ backgroundImage: FADE }}
      />
      {/* The kinds, over the bar while it's in use: below lg one row, from the
          bar's left edge, swiped sideways out to the panel's sides; on desktop
          two rows, however narrow the bar gets */}
      <ul
        inert={!typing}
        data-on={typing || undefined}
        aria-label="Kinds of work"
        className="group pointer-events-none absolute bottom-[66px] left-1/2 m-0 flex w-full -translate-x-1/2 list-none gap-1.5 p-0 max-lg:overflow-x-auto max-lg:overscroll-x-contain max-lg:px-[max(35px,calc(50%-240px))] max-lg:[scrollbar-width:none] data-on:pointer-events-auto lg:flex-wrap lg:bottom-[calc(max(44px,var(--u)*50)+var(--u)*24)] lg:w-[max(480px,calc(var(--u)*480))] lg:justify-center lg:max-w-none"
      >
        {KINDS.map(({ name: kind, n }, i) => {
          const on = value === kind;
          return (
            <li
              key={kind}
              style={{ "--i": KINDS.length - i } as React.CSSProperties}
              className="shrink-0 translate-y-2 opacity-0 transition-[translate,opacity] duration-150 ease-out group-data-on:translate-y-0 group-data-on:opacity-100 group-data-on:delay-[calc(var(--i)*25ms)] group-data-on:duration-300"
            >
              <button
                type="button"
                aria-pressed={on}
                // (the bar keeps the focus until the choice is made)
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(on ? "" : kind);
                  input.current?.blur();
                }}
                className="flex h-10 lg:h-[max(36px,calc(var(--u)*40))] cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 font-ui text-[14px] lg:text-[max(14px,calc(var(--u)*14))] leading-none font-medium whitespace-nowrap text-ink transition-colors lg:not-aria-pressed:hover:text-accent aria-pressed:bg-black aria-pressed:text-white"
              >
                {kind}
                <span className="font-normal tabular-nums opacity-50">{n}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          input.current?.blur(); // the list is already there: the keyboard goes
        }}
        className="pointer-events-auto absolute bottom-2 left-1/2 flex h-12.5 w-[calc(100%-70px)] max-w-[480px] -translate-x-1/2 items-center overflow-clip rounded-card glass [corner-shape:squircle] lg:focus-within:bg-white/70 transition-colors duration-200 lg:bottom-[calc(var(--u)*16)] lg:h-[max(44px,calc(var(--u)*50))] lg:w-[max(290px,calc(var(--u)*440))] lg:max-w-none"
      >
        {!value && !typing && !!KINDS.length && <Wish still={still} />}
        {/* 16 drawn at 14: under 16, iOS zooms the page in on focus */}
        <input
          ref={input}
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Search projects"
          placeholder={typing ? "Name, client, kind or year" : ""}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setTyping(true)}
          onBlur={() => setTyping(false)}
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            if (value) onChange("");
            else e.currentTarget.blur();
          }}
          className="h-[114.29%] w-[114.29%] shrink-0 origin-left scale-[0.875] bg-transparent pr-[150px] pl-[18.3px] font-ui text-[16px] leading-[1.3] font-medium text-ink outline-none placeholder:text-ink placeholder:opacity-50 placeholder-shown:pr-4 lg:size-full lg:scale-100 lg:pl-[max(20px,calc(var(--u)*20))] lg:text-[max(14px,calc(var(--u)*14))]"
        />
        {value.trim() && (
          <span
            aria-hidden
            className="pointer-events-none absolute right-12.5 lg:right-[max(40px,calc(var(--u)*40))] font-ui text-[14px] lg:text-[max(14px,calc(var(--u)*14))] leading-[1.3] whitespace-nowrap text-ink opacity-50"
          >
            {found} {found === 1 ? "project" : "projects"}
          </span>
        )}
        {value && (
          <button
            type="button"
            aria-label="Clear search"
            // (keeps the keyboard up)
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => onChange("")}
            className="absolute inset-y-0 right-0 grid w-12.5 lg:w-[max(48px,calc(var(--u)*48))] cursor-pointer place-items-center text-ink"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
              <path
                d="m4 4 8 8M12 4l-8 8"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}
      </form>
      <p aria-live="polite" className="sr-only">
        {value.trim() && `${found} ${found === 1 ? "project" : "projects"}`}
      </p>
    </div>
  );
}
