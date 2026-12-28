import data from "@/content/about.json";
import type { Img } from "@/lib/work";

// About's words, portrait and links: content/about.json, edited in the studio
// (docs/STUDIO.md). The email, phone and profiles show elsewhere on the site
// too (lib/site.ts).
export type About = {
  portrait: Img;
  /** One entry a line: the line breaks on wide screens. */
  headline: string[];
  statement: string[];
  clients: string[];
  /** Ends the clients, in grey. */
  clientsMore?: string;
  experience: [name: string, years: string, url?: string][];
  capabilities: string[];
  email: string;
  phone: string;
  socials: [name: string, url: string][];
};

export const about = data as unknown as About;

/** Keeps short words from being left alone at the end of a line: a sentence's
 *  first "I design", "I'm Hiếu", "for 4+ years". */
export const glue = (line: string) =>
  line
    .replace(/(^|[.!?] )I /g, "$1I\u00a0")
    .replace(/I'm /g, "I'm\u00a0")
    .replace(/ (\d\S*) /g, "\u00a0$1\u00a0");
