import { Panel } from "@/components/panel";
import { WorkHome } from "@/components/work-home";

export const metadata = { alternates: { canonical: "/" } };

// Work, the site's front page ("/") — Figma 36:1789: a strip of project covers, names on the left;
// the panel is the scroller and snaps once per project. Phones and tablets: the list of all
// projects instead (Figma 110:5716).
export default function WorkPage() {
  return (
    <Panel
      label="Work"
      className="lg:snap-y lg:snap-mandatory lg:overscroll-none! [scrollbar-width:none]"
    >
      <h1 className="sr-only">Work</h1>
      <WorkHome />
    </Panel>
  );
}
