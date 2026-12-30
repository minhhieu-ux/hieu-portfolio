import type { Metadata } from "next";
import { Nowhere } from "@/components/nowhere";
import { titleOf } from "@/lib/site";

export const metadata: Metadata = { title: titleOf("Page not found") };

// Any other wrong address (/about/xyz): a page of its own, no shell.
export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col">
      <Nowhere />
    </main>
  );
}
