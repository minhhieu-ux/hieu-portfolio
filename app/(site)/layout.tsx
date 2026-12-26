import { Available } from "@/components/available";
import { BentoIntro } from "@/components/bento-intro";
import { LocalTime } from "@/components/local-time";
import { MobileTabs, MobileTopBar } from "@/components/mobile-chrome";
import { PanelFrame } from "@/components/panel-frame";
import { Sidebar } from "@/components/sidebar";

// Shell for Work, About, Playground (Figma section 14:1279).
// 1920×1080: padding 8, left column 467, 12 gap, right panel 1425
// (Figma 62:3194).
// Sizes are Figma px via --u (globals.css), so desktop scales as one.
//
// The right panel's frame (components/panel-frame.tsx; bare on the
// Playground and in a Work case study) lives here, in the layout, so it never remounts:
// changing page swaps only what's inside it (see components/panel.tsx).
// On desktop the shell is exactly one screen tall and the page itself never
// scrolls; only the panel's content does. Phones and tablets: one screen
// too — a top bar, the panel (the only thing that scrolls), and on phones a
// tab bar at the foot (components/mobile-chrome.tsx); no sidebar.
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <BentoIntro className="flex h-dvh flex-col gap-1.5 overflow-clip p-2 lg:grid lg:grid-cols-[calc(467*var(--u))_minmax(0,1fr)] lg:gap-3">
      <MobileTopBar />
      <Sidebar />
      <PanelFrame>
        {children}
        <LocalTime />
        <Available />
      </PanelFrame>
      <MobileTabs />
    </BentoIntro>
  );
}
