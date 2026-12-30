import { Nowhere } from "@/components/nowhere";
import { Panel } from "@/components/panel";

// An address that is no project's (/nothing-here): inside the site's shell.
export default function NotFound() {
  return (
    <Panel label="Page not found">
      <Nowhere />
    </Panel>
  );
}
