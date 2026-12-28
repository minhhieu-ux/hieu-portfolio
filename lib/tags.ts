import type { Tag } from "@/lib/settings";

// Tags: the kinds of work a project can be found by, on the buttons of the
// search (components/work-search.tsx). Each project has its own (lib/work.ts);
// their order and words are in the settings (lib/settings.ts).

/** Accents and case don't count: "Orée" is found by "oree". */
export const plain = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();

/** Every tag, in order, and on how many projects. */
export const countTags = (tags: Tag[], projects: { tags?: string[] }[]) =>
  tags.map((t) => ({
    ...t,
    n: projects.filter((p) => p.tags?.includes(t.name)).length,
  }));
