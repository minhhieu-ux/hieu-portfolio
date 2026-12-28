import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteTitle, titleOf } from "@/lib/site";
import { projects, slugOf } from "@/lib/work";
import WorkPage from "../page";

// One project's own address (/infilogis): Work, which opens that project's
// case study straight away (lib/study-url.ts), with a title and a link
// preview of its own. Its picture is public/images/og/<slug>.jpg (1200×630).
const find = async (params: PageProps<"/[project]">["params"]) => {
  const { project } = await params;
  return projects.find((p) => slugOf(p) === project);
};

// Only ever loaded as a page of its own (inside the site a case study opens in
// place), and there's nothing to show before the name is known. An unknown name
// gets the not-found page (noindex; its status is 200, as Next streams it).
export const instant = false;

export const generateStaticParams = () =>
  projects.map((p) => ({ project: slugOf(p) }));

export async function generateMetadata({
  params,
}: PageProps<"/[project]">): Promise<Metadata> {
  const p = await find(params);
  if (!p) return { title: siteTitle };
  const title = titleOf(p.name);
  const url = `/${slugOf(p)}`;
  const image = { url: `/images/og${url}.jpg`, width: 1200, height: 630 };
  return {
    title,
    description: p.intro,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      siteName: "Minh Hiếu",
      title,
      description: p.short,
      url,
      images: [{ ...image, alt: p.name }],
    },
    twitter: { card: "summary_large_image", images: [image] },
  };
}

export default async function ProjectPage({ params }: PageProps<"/[project]">) {
  if (!(await find(params))) notFound();
  return <WorkPage />;
}
