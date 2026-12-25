"use client";

import { usePathname } from "next/navigation";
import { allProjects } from "@/lib/site";
import { useWorkAside } from "@/lib/work-open";

// "Available for freelance work": pinned to the top-right corner of the
// right-hand panel on every page but All projects. It lives in the layout, above whatever
// the page puts in the panel, so it never moves or scrolls. Desktop only:
// phones and tablets have it in their top bar.
export function Available() {
  // Steps aside as soon as a Work cover starts opening, back as soon as it
  // starts closing. Not on All projects (the cards run to the corner).
  const pathname = usePathname();
  const hidden = useWorkAside() || pathname === allProjects;
  return (
    <p
      aria-hidden={hidden || undefined}
      className={`transition-opacity duration-300 ${hidden ? "opacity-0" : ""} pointer-events-none absolute top-2 right-2 z-20 max-lg:hidden m-0 flex h-8 items-center gap-3 rounded-full bg-white pr-4 pl-3.5 font-ui text-email font-normal text-black`}
    >
      <span aria-hidden className="relative flex size-1.5">
        {/* The ping stops while it's out of sight */}
        {!hidden && (
          <span className="absolute inset-0 rounded-full bg-accent motion-safe:animate-ping" />
        )}
        <span className="relative size-1.5 rounded-full bg-accent" />
      </span>
      Available for freelance work
    </p>
  );
}
