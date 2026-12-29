"use client";

import { allProjects } from "@/lib/site";
import { useWorkAside } from "@/lib/work-open";
import { usePage } from "@/lib/study-url";

// "Available for freelance": pinned to the top-right corner of the
// right-hand panel on every page but All projects. It lives in the layout, above whatever
// the page puts in the panel, so it never moves or scrolls. Desktop only:
// phones and tablets have it in their top bar. 36 high (Figma 137:9908); the
// least sizes go with the text's (12px), so it keeps its shape on a laptop.
// The dot is as far from the left end as from the top and the bottom.
export function Available() {
  // Steps aside as soon as a Work cover starts opening, back as soon as it
  // starts closing. Not on All projects (the cards run to the corner).
  const pathname = usePage();
  const hidden = useWorkAside() || pathname === allProjects;
  return (
    <p
      aria-hidden={hidden || undefined}
      className={`transition-opacity duration-300 ${hidden ? "opacity-0" : ""} pointer-events-none absolute top-2 right-2 z-20 max-lg:hidden m-0 flex [--dot:max(5px,calc(var(--u)*6))] [--tall:max(31px,calc(var(--u)*36))] h-(--tall) items-center gap-[max(10px,calc(var(--u)*12))] rounded-full bg-white pr-[max(14px,calc(var(--u)*16))] pl-[calc((var(--tall)-var(--dot))/2)] font-ui text-email font-normal text-black`}
    >
      <span aria-hidden className="relative flex size-(--dot)">
        {/* The ping stops while it's out of sight */}
        {!hidden && (
          <span className="absolute inset-0 rounded-full bg-accent motion-safe:animate-ping" />
        )}
        <span className="relative size-full rounded-full bg-accent" />
      </span>
      Available for freelance
    </p>
  );
}
