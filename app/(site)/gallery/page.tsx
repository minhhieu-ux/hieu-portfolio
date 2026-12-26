import { Panel } from "@/components/panel";
import { Showreel } from "@/components/showreel";

// Gallery: the Dribbble shots as a three-column wall to browse — drifting
// columns, parallax scroll, click a shot to open it (components/showreel.tsx).
export default function GalleryPage() {
  return (
    <Panel label="Gallery — selected shots">
      <Showreel />
    </Panel>
  );
}
