import { Panel } from "@/components/panel";
import { Showreel } from "@/components/showreel";

// Playground: the Dribbble shots as a three-column wall to browse — drifting
// columns, parallax scroll, click a shot to open it (components/showreel.tsx).
export default function PlaygroundPage() {
  return (
    <Panel label="Playground — selected shots">
      <Showreel />
    </Panel>
  );
}
