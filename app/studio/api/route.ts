import { APPS, PLAYS, SITES } from "@/lib/blocks";
import { foreign, gate, isSetUp } from "@/lib/studio/auth";
import { sizesOf } from "@/lib/clips";
import { LIVE } from "@/lib/shots";
import {
  check,
  checkAbout,
  checkGallery,
  checkSettings,
} from "@/lib/studio/check";
import {
  Clash,
  FAVICON,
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
    const all = {
      projects: JSON.parse(texts.projects),
      about: JSON.parse(texts.about),
      gallery: JSON.parse(texts.gallery),
      settings: JSON.parse(texts.settings),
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
    };
    return Response.json(all, {
      headers: { "cache-control": "private, no-store" },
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
        .matchAll(/"(\/(?:images|videos|audio)\/[^"]+)"/g),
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
      settings?: unknown;
      base?: string;
      files?: Files;
    };
    const { projects, errors: e1 } = check(body.projects);
    const { about, errors: e2 } = checkAbout(body.about);
    const { gallery, errors: e3 } = checkGallery(body.gallery);
    const { settings, errors: e4 } = checkSettings(body.settings, projects);
    const errors = [...e1, ...e2, ...e3, ...e4];
    if (errors.length)
      return Response.json({ error: errors.join("\n") }, { status: 400 });
    const before = await store().read();
    if (before.base !== body.base) throw new Clash();
    const file = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;
    const texts = {
      projects: file(projects),
      about: file(about),
      gallery: file(gallery),
      settings: file(settings),
    };
    const was = used(before.texts);
    const now = used(texts);
    const changed = Object.fromEntries(
      Object.entries(texts).filter(([n, t]) => t !== before.texts[n as Name]),
    );
    const newIcon =
      settings.icon.main !== JSON.parse(before.texts.settings).icon?.main;
    const add = Object.fromEntries(
      Object.entries(body.files ?? {}).filter(
        ([p, id]) =>
          /^[0-9a-f]{40}$/.test(id) &&
          ((OWN.test(p) && now.has(p)) || (p === FAVICON && newIcon)),
      ),
    );
    // Everything new has to have come with it, or the page would show a hole
    // (what an older draft uses may be there still, though no longer in use)
    const lost: string[] = [];
    for (const p of now)
      if (!was.has(p) && !add[p] && !(await store().has(p))) lost.push(p);
    if (lost.length)
      return Response.json(
        { error: `Thiếu file, hãy tải lên lại:\n${lost.join("\n")}` },
        { status: 400 },
      );
    const drop = [...was].filter((p) => !now.has(p) && OWN.test(p));
    if (!Object.keys(changed).length)
      return Response.json({
        ...{ commit: "", base: before.base },
        ...{ projects, about, gallery, settings },
      });
    const { commit, base } = await store().publish(
      changed,
      before.base,
      add,
      drop,
      `Update ${Object.keys(changed).join(", ")} from the studio`,
    );
    return Response.json({ commit, base, projects, about, gallery, settings });
  } catch (e) {
    return fail(e);
  }
}
