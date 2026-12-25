import { PageTransition } from "@/components/page-transition";

// Templates remount on every navigation, so the enter animation replays.
export default function Template({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
