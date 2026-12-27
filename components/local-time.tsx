"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { allProjects } from "@/lib/site";
import { useDesktop } from "@/lib/use-desktop";
import { useWorkAside } from "@/lib/work-open";

// "Hanoi, UTC+7 23:14:36" (Figma 67:3694): the local time, ticking, pinned
// to the top-left corner of the right-hand panel (the "Available" pill has
// the other one). Instrument Sans Regular 13, white through
// mix-blend-difference, so it reads dark on the grey and light over a cover.
// Desktop only: phones and tablets have it in their top bar.
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

/** The time in Hanoi, ticking each second (empty until the client runs). */
export function useHanoiTime() {
  const [now, setNow] = useState("");
  useEffect(() => {
    const tick = () => setNow(clock.format(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/** Not mounted on phones and tablets: it would tick there unseen. */
export function LocalTime() {
  return useDesktop() ? <Clock /> : null;
}

function Clock() {
  // Steps aside with the "Available" pill while a case study is open (the
  // back button sits in this corner then).
  // All projects has its back button in this corner too.
  const pathname = usePathname();
  const hidden = useWorkAside() || pathname === allProjects;
  // Only on the client: the server's clock would never match.
  const now = useHanoiTime();
  return (
    <p
      aria-hidden={hidden || undefined}
      className={`transition-opacity duration-300 ${hidden ? "opacity-0" : ""} pointer-events-none absolute top-2 left-2 z-20 max-lg:hidden m-0 flex h-8 items-center px-3 font-ui text-[max(12px,calc(var(--u)*13))] font-normal tracking-[0.01em] whitespace-nowrap text-white mix-blend-difference`}
    >
      <span className="text-white/50">Hanoi, UTC+7</span>
      <time className="ml-[0.25em] tabular-nums">{now}</time>
    </p>
  );
}
