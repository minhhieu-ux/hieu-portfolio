import type { Metadata } from "next";
import { Panel } from "@/components/panel";
import { Showreel } from "@/components/showreel";

export const metadata: Metadata = { title: "Playground" };

// Playground: the Dribbble shots as a three-column wall to browse — drifting
// columns, parallax scroll, click a shot to open it (components/showreel.tsx).
export default function PlaygroundPage() {
  return (
    <Panel label="Playground — selected shots">
      <Showreel />
    </Panel>
  );
}
