import { Available } from "@/components/available";
import { BentoIntro } from "@/components/bento-intro";
import { LocalTime } from "@/components/local-time";
import { MobileTop } from "@/components/mobile-chrome";
import { MobilePress } from "@/components/mobile-press";
import { PanelFrame } from "@/components/panel-frame";
import { MobileBuddy } from "@/components/mobile-buddy";
import { Sidebar } from "@/components/sidebar";
import { UiSounds } from "@/components/ui-sounds";

// Shell for Work, About, Gallery (Figma section 14:1279).
// 1920×1080: padding 8, left column 467, 12 gap, right panel 1425
// (Figma 62:3194).
// Sizes are Figma px via --u (globals.css), so desktop scales as one.
//
// The right panel's frame (components/panel-frame.tsx; bare on the
// Gallery and in a Work case study) lives here, in the layout, so it never remounts:
// changing page swaps only what's inside it (see components/panel.tsx).
// On desktop the shell is exactly one screen tall and the page itself never
// scrolls; only the panel's content does. Phones and tablets: one screen
// too — a top bar, with the menu behind its button, and the panel (the only
// thing that scrolls): components/mobile-chrome.tsx; no sidebar.
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <BentoIntro className="flex h-(--screen) flex-col gap-1.5 overflow-clip p-2 max-lg:pb-(--foot) lg:grid lg:h-dvh lg:grid-cols-[calc(467*var(--u))_minmax(0,1fr)] lg:gap-3">
        <MobileTop />
        <Sidebar />
        <PanelFrame>
          {children}
          <LocalTime />
          <Available />
        </PanelFrame>
      </BentoIntro>
      <MobileBuddy />
      <UiSounds />
      <MobilePress />
    </>
  );
}
