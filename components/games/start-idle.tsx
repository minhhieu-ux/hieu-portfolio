import { HomeBuddy } from "@/components/illustrations/home-buddy";

// The idle screen of the sidebar game card (Figma 60:2735, the same on
// every page): the mascot in the middle of the card (25.5 below centre,
// 220 wide), and "Start game" (no background) 32 from the bottom (padding
// 16 · 24, Sixrow Bold 16, tracking 2%). The button is marked `data-start`, so GameShell starts the
// game when it's pressed.
export function StartIdle() {
  return (
    <>
      <HomeBuddy className="pointer-events-none absolute top-[calc(50%+var(--u)*25.5)] left-1/2 aspect-[34/20] w-[calc(220*var(--u))] -translate-1/2" />
      <button
        type="button"
        data-start
        aria-label="Start game"
        className="absolute bottom-[calc(var(--u)*32)] left-1/2 -translate-x-1/2 cursor-pointer rounded-full py-[max(12px,calc(var(--u)*16))] px-[max(18px,calc(var(--u)*24))] text-black transition-[color,transform] duration-300 outline-none hover:text-accent focus-visible:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.97]"
      >
        <span className="block font-pixel text-[max(14px,calc(var(--u)*16))] leading-none font-bold tracking-[0.02em] whitespace-nowrap uppercase [text-box:trim-both_cap_alphabetic]">
          Start game
        </span>
      </button>
    </>
  );
}
