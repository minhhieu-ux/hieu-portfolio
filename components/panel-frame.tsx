"use client";

import { usePathname } from "next/navigation";
import { allProjects } from "@/lib/site";
import { useWorkAside, useWorkFoot } from "@/lib/work-open";

// The right-hand panel's frame (the raised card). Bare — no shadow, the
// content straight on the page's grey — on the Gallery, All projects and while a Work
// case study is open: there the pictures are the frame. The frame comes
// back once the study's foot is in view: the foot fills the panel's edges,
// so it reads as a card lined up with the sidebar's. On phones and tablets
// About is cards of its own (the dials, its words), so there the
// frame is only the space they scroll in, cut at its top (--cards-clip), so
// the gap under the bar stays clear. There, too, the page keeps its
// height (--panel-h) while the open menu shortens the frame.
export function PanelFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const study = useWorkAside();
  const foot = useWorkFoot();
  const bare =
    pathname === "/gallery" || (study ? !foot : pathname === allProjects);
  // Below lg Work is a list, as All projects: no frame round it either.
  // Its foot is square: rounded, the pictures' edge shows as a hairline through
  // the fade over it (work-search.tsx).
  const list = pathname === "/" && !foot;
  const fades = !study && (pathname === "/" || pathname === allProjects);
  return (
    <div
      data-card
      data-site-panel
      data-bare={bare || undefined}
      data-list={list || undefined}
      data-fades={fades || undefined}
      data-cards={pathname === "/about" || undefined}
      className="neu @container relative min-h-0 flex-1 overflow-clip transition-shadow duration-500 data-bare:shadow-none max-lg:data-list:shadow-none max-lg:data-fades:rounded-b-none max-lg:data-cards:overflow-visible max-lg:data-cards:[clip-path:var(--cards-clip)] max-lg:data-cards:shadow-none max-lg:[&>section]:bottom-auto max-lg:[&>section]:h-[var(--page-h,var(--panel-h))] max-lg:[&>[role=dialog]]:bottom-auto max-lg:[&>[role=dialog]]:h-(--panel-h) lg:flex-none"
    >
      {children}
    </div>
  );
}
