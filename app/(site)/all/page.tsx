import type { Metadata } from "next";
import { AllWork } from "@/components/all-work";
import { Panel } from "@/components/panel";
import { metaOf } from "@/lib/site";

export const metadata: Metadata = metaOf("all");

// All projects — Figma 69:3939: every project as a card in three staggered
// columns, a back button to Work, and "I want to see" to filter them.
export default function AllWorkPage() {
  return (
    <Panel label="All projects" className="[scrollbar-width:none]">
      <h1 className="sr-only">All projects</h1>
      <AllWork base="/all" />
    </Panel>
  );
}
