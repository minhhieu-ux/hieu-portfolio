import Link from "next/link";

/** What a wrong address shows, in the site's own look. */
export function Nowhere() {
  return (
    <div className="flex min-h-full flex-1 flex-col items-center justify-center gap-[max(16px,calc(var(--u)*24))] px-6 text-center text-black">
      <h1 className="m-0 font-ui text-[max(28px,calc(var(--u)*48))] max-lg:text-[clamp(28px,8.4vw,48px)] whitespace-nowrap leading-none font-medium tracking-[-0.02em]">
        Page not found
      </h1>
      <Link
        href="/"
        className="flex h-[max(40px,calc(var(--u)*42))] items-center rounded-full bg-background px-[max(18px,calc(var(--u)*21))] font-pixel text-pixel leading-none font-medium tracking-[0.02em] uppercase shadow-neu transition-[color,box-shadow] duration-300 outline-none hover:text-accent focus-visible:text-accent active:shadow-neu-pressed"
      >
        <span className="block [text-box:trim-both_cap_alphabetic]">
          Back to work
        </span>
      </Link>
    </div>
  );
}
