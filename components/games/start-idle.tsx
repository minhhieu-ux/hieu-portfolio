import { HomeBuddy } from "@/components/illustrations/home-buddy";

// The idle screen of the sidebar game card (Figma 60:2735, the same on
// every page): the mascot in the middle of the card (25.5 below centre,
// 220 wide), and "▶ Start game" (no background) 32 from the bottom (padding
// 16 · 24 left · 28 right, the triangle 12 from the label, Sixrow Bold 16,
// tracking 2%); below lg 24 from the bottom, 48 tall. The button is marked `data-start`, so GameShell starts the
// game when it's pressed.
export function StartIdle() {
  return (
    <>
      <HomeBuddy className="pointer-events-none absolute top-[calc(50%+var(--u)*25.5)] left-1/2 aspect-[34/20] w-[calc(220*var(--u))] -translate-1/2" />
      <button
        type="button"
        data-start
        aria-label="Start game"
        className="group absolute bottom-[calc(var(--u)*32)] left-1/2 flex -translate-x-1/2 cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-full max-lg:bottom-6 max-lg:h-12 max-lg:py-0 py-[max(12px,calc(var(--u)*16))] pr-[max(20px,calc(var(--u)*28))] pl-[max(18px,calc(var(--u)*24))] text-black transition-[color,transform] duration-300 outline-none hover:text-accent focus-visible:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.97]"
      >
        <svg
          viewBox="0 0 9 11"
          aria-hidden
          className="h-[max(9px,calc(var(--u)*11))] w-[max(7px,calc(var(--u)*9))] fill-current transition-transform duration-300 ease-out group-hover:translate-x-0.5"
        >
          <path d="M0 0 9 5.5 0 11Z" />
        </svg>
        <span className="block font-pixel text-[max(14px,calc(var(--u)*16))] leading-none font-bold tracking-[0.02em] whitespace-nowrap uppercase [text-box:trim-both_cap_alphabetic]">
          Start game
        </span>
      </button>
    </>
  );
}
