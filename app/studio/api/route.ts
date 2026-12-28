import { APPS, PLAYS, SITES } from "@/lib/blocks";
import { foreign, gate, isSetUp } from "@/lib/studio/auth";
import { sizesOf } from "@/lib/clips";
import { LIVE } from "@/lib/shots";
import { check, checkAbout, checkGallery } from "@/lib/studio/check";
import {
  Clash,
  OWN,
  ready,
  store,
  type Files,
  type Name,
  type Texts,
} from "@/lib/studio/store";

const fail = (e: unknown) =>
  e instanceof Clash
    ? Response.json({ error: "clash" }, { status: 409 })
    : Response.json(
        { error: e instanceof Error ? e.message : "Có lỗi" },
        { status: 500 },
      );

export async function GET() {
  const no = await gate();
  if (no) return no;
  if (!ready()) return Response.json({ error: "setup" }, { status: 503 });
  try {
    const { texts, base } = await store().read();
    return Response.json({
      projects: JSON.parse(texts.projects),
      about: JSON.parse(texts.about),
      gallery: JSON.parse(texts.gallery),
      base,
      local: store().local,
      locked: isSetUp(),
      blocks: [
        ...Object.keys(SITES).map((site) => ({ site })),
        ...Object.keys(APPS).map((app) => ({ app })),
        ...PLAYS.map((play) => ({ play })),
      ],
      lives: Object.entries(LIVE).map(([live, s]) => ({
        live,
        title: s.title,
        src: s.image.src,
      })),
    });
  } catch (e) {
    return fail(e);
  }
}

const used = (texts: Texts) =>
  new Set(
    [
      ...Object.values(texts)
        .join("\n")
        .matchAll(/"(\/(?:images|videos)\/[^"]+)"/g),
    ].flatMap(([, src]) =>
      src.startsWith("/videos/")
        ? sizesOf(src).map((w) => `public${src}-${w}.mp4`)
        : [`public${src}`],
    ),
  );

export async function POST(request: Request) {
  const no = foreign(request) ?? (await gate());
  if (no) return no;
  try {
    const body = (await request.json()) as {
      projects?: unknown;
      about?: unknown;
      gallery?: unknown;
      base?: string;
      files?: Files;
    };
    const { projects, errors: e1 } = check(body.projects);
    const { about, errors: e2 } = checkAbout(body.about);
    const { gallery, errors: e3 } = checkGallery(body.gallery);
    const errors = [...e1, ...e2, ...e3];
    if (errors.length)
      return Response.json({ error: errors.join("\n") }, { status: 400 });
    const before = await store().read();
    if (before.base !== body.base) throw new Clash();
    const file = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;
    const texts = {
      projects: file(projects),
      about: file(about),
      gallery: file(gallery),
    };
    const was = used(before.texts);
    const now = used(texts);
    const changed = Object.fromEntries(
      Object.entries(texts).filter(([n, t]) => t !== before.texts[n as Name]),
    );
    const add = Object.fromEntries(
      Object.entries(body.files ?? {}).filter(
        ([p, id]) => OWN.test(p) && /^[0-9a-f]{40}$/.test(id) && now.has(p),
      ),
    );
    // Everything new has to have come with it, or the page would show a hole
    const lost = [...now].filter((p) => !was.has(p) && !add[p]);
    if (lost.length)
      return Response.json(
        { error: `Thiếu file, hãy tải lên lại:\n${lost.join("\n")}` },
        { status: 400 },
      );
    const drop = [...was].filter((p) => !now.has(p) && OWN.test(p));
    const commit = await store().publish(
      changed,
      before.base,
      add,
      drop,
      `Update ${Object.keys(changed).join(", ")} from the studio`,
    );
    const { base } = commit ? { base: null } : await store().read();
    return Response.json({ commit, base, projects, about, gallery });
  } catch (e) {
    return fail(e);
  }
}
