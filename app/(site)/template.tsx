// Remounts on every page change inside the shell, which replays the panel
// content's fade-in. The sidebar and the panel frame live in the layout and
// persist.
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return children;
}
