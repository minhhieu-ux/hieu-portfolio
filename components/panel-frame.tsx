"use client";

import { usePathname } from "next/navigation";
import { allProjects } from "@/lib/site";
import { useWorkAside, useWorkFoot } from "@/lib/work-open";

// The right-hand panel's frame (the raised card). Bare — no shadow, the
// content straight on the page's grey — on the Playground, All projects and while a Work
// case study is open: there the pictures are the frame. The frame comes
// back once the study's foot is in view: the foot fills the panel's edges,
// so it reads as a card lined up with the sidebar's.
export function PanelFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const study = useWorkAside();
  const foot = useWorkFoot();
  const bare =
    pathname === "/playground" || (study ? !foot : pathname === allProjects);
  return (
    <div
      data-card
      data-site-panel
      data-bare={bare || undefined}
      className="neu @container relative min-h-0 flex-1 overflow-clip transition-shadow duration-500 data-bare:shadow-none lg:flex-none"
    >
      {children}
    </div>
  );
}
