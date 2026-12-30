import { APPS, PLAYS, SITES } from "@/lib/blocks";
import { slugify } from "@/lib/slug";
import type { About } from "@/lib/about";
import { EFFECTS, VOLUME_MAX, type Settings, type Tag } from "@/lib/settings";
import { LIVE, type ShotEntry } from "@/lib/shots";
import { plain } from "@/lib/tags";
import { missing, SHOTS_MIN } from "./guide";
import type { Entry, Img } from "@/lib/work";

// What the studio sends is taken apart and put together again here: only
// known fields, of the right kind, ever reach content/.

// Addresses that aren't a project's
const TAKEN = [
  "all",
  "about",
  "gallery",
  "work",
  "playground",
  "studio",
  "images",
  "videos",
  "audio",
  "api",
  "robots",
  "sitemap",
  "index",
  "404",
  "500",
];

type Loose = Record<string, unknown>;
const obj = (v: unknown): Loose =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Loose) : {};
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
// Too long, or half a letter (an emoji cut in two stops the build), is said,
// never cut or changed on the quiet.
const reader = (errors: string[], who: string) => ({
  text(v: unknown, max: number) {
    if (typeof v !== "string") return undefined;
    const t = v.replace(/\p{Surrogate}/gu, "").trim();
    if (t.length > max)
      errors.push(
        `${who}: “${[...t].slice(0, 24).join("")}…” dài ${t.length} ký tự, tối đa ${max}`,
      );
    return t || undefined;
  },
  colour(v: unknown) {
    if (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)) return v;
    if (v) errors.push(`${who}: màu “${String(v)}” chưa đúng, ví dụ #fa5620`);
    return undefined;
  },
});
const file = (v: unknown, start: "/images/" | "/videos/" | "/audio/") =>
  typeof v === "string" &&
  v.startsWith(start) &&
  /^[\w\-./]+$/.test(v) &&
  !v.includes("..")
    ? v
    : undefined;
const img = (v: unknown): Img | undefined => {
  const { src, width, height } = obj(v);
  const s = file(src, "/images/");
  const ok = [width, height].every(
    (n) => Number.isInteger(n) && (n as number) > 0 && (n as number) < 20000,
  );
  return s && ok
    ? { src: s, width: width as number, height: height as number }
    : undefined;
};
// JSON leaves out what's undefined; so does this, for a tidy file.
const tidy = <T extends object>(o: T) =>
  Object.fromEntries(
    Object.entries(o).filter(([, v]) => v !== undefined && v !== false),
  ) as T;

export function check(input: unknown): { projects: Entry[]; errors: string[] } {
  const errors: string[] = [];
  const slugs = new Set<string>();
  const projects = list(input).map((raw, i) => {
    const p = obj(raw);
    const who =
      (typeof p.name === "string" && p.name.trim().slice(0, 40)) ||
      `Dự án số ${i + 1}`;
    const { text, colour } = reader(errors, who);
    const name = text(p.name, 60) ?? "";
    const slug = slugify(name);
    if (!slug) errors.push(`${who}: chưa có tên`);
    else if (TAKEN.includes(slug))
      errors.push(`${who}: tên này đã dùng cho một trang khác`);
    else if (slugs.has(slug)) errors.push(`${who}: trùng tên với dự án khác`);
    slugs.add(slug);
    const cover = obj(p.cover);
    const desktop = img(cover.desktop);
    const entry = tidy({
      name,
      ongoing: p.ongoing === true,
      short: text(p.short, 200) ?? "",
      intro: text(p.intro, 1500) ?? "",
      client: text(p.client, 120),
      year:
        Number.isInteger(p.year) &&
        (p.year as number) > 1990 &&
        (p.year as number) < 2100
          ? (p.year as number)
          : undefined,
      studio: text(p.studio, 120),
      services: list(p.services)
        .map((s) => text(s, 60))
        .filter((s) => s !== undefined),
      tags: [
        ...new Set(
          list(p.tags)
            .map((s) => text(s, 30))
            .filter((s) => s !== undefined),
        ),
      ],
      credits: (() => {
        const c = list(p.credits).flatMap((x): [string, string][] => {
          const [label, names] = list(x);
          const l = text(label, 40);
          const n = text(names, 600);
          if (!l && !n) return [];
          if (!l || !n) {
            errors.push(`${who}: người tham gia cần đủ nhãn và tên`);
            return [];
          }
          return [[l, n]];
        });
        return c.length ? c : undefined;
      })(),
      demo: (() => {
        const d = list(p.demo).flatMap((x): [string, string][] => {
          const [label, url] = list(x);
          const l = text(label, 40);
          const u = text(url, 400);
          if (!l && !u) return [];
          if (!l || !u || !/^https?:\/\/[^\s"<>]+$/.test(u)) {
            errors.push(`${who}: link demo cần đủ tên và địa chỉ https://`);
            return [];
          }
          return [[l, u]];
        });
        return d.length ? d : undefined;
      })(),
      cover: tidy({
        desktop: desktop as Img,
        video: file(cover.video, "/videos/"),
      }),
      tint: colour(p.tint) ?? "#868686",
      flat: colour(p.flat),
      og: file(p.og, "/images/") ?? "",
      backdrop: file(p.backdrop, "/images/"),
      gallery: list(p.gallery).flatMap((x): Entry["gallery"] => {
        const g = obj(x);
        const pic = img(g.img);
        if (pic)
          return [
            tidy({
              img: pic,
              video: file(g.video, "/videos/"),
              half: g.half === true,
              parallax: g.parallax === true,
            }),
          ];
        if (typeof g.site === "string" && Object.hasOwn(SITES, g.site))
          return [{ site: g.site }];
        if (typeof g.app === "string" && Object.hasOwn(APPS, g.app))
          return [{ app: g.app }];
        const play = PLAYS.find((k) => k === g.play);
        return play ? [{ play }] : [];
      }),
    }) as Entry;
    for (const m of missing(entry)) errors.push(`${who}: thiếu ${m}`);
    return entry;
  });
  if (projects.length < 8)
    errors.push("Màn Work cần ít nhất 8 dự án để vòng ảnh đủ dài");
  return { projects, errors };
}

const link = (v: unknown) =>
  typeof v === "string" && /^https?:\/\/[^\s"<>]+$/.test(v.trim())
    ? v.trim()
    : undefined;

export function checkAbout(input: unknown): {
  about: About;
  errors: string[];
} {
  const errors: string[] = [];
  const a = obj(input);
  const { text } = reader(errors, "About");
  const lines = (v: unknown) =>
    list(v)
      .map((l) => text(l, 120))
      .filter((l) => l !== undefined);
  const need = <T>(v: T | undefined, what: string) => {
    if (!v || (Array.isArray(v) && !v.length))
      errors.push(`About: thiếu ${what}`);
    return v as T;
  };
  const rows = (v: unknown, what: string) =>
    list(v).flatMap((r): [string, string, string][] => {
      const [x, y, z] = list(r);
      const row = [text(x, 60) ?? "", text(y, 400) ?? "", text(z, 400) ?? ""];
      if (row.every((c) => !c)) return [];
      if (!row[0]) errors.push(`About: ${what} có dòng chưa có tên`);
      return [row as [string, string, string]];
    });
  const about: About = tidy({
    portrait: need(img(a.portrait), "ảnh chân dung"),
    headline: need(lines(a.headline), "câu mở đầu"),
    statement: need(lines(a.statement), "câu bên phải"),
    clients: need(lines(a.clients), "khách hàng"),
    clientsMore: text(a.clientsMore, 40),
    experience: rows(a.experience, "Experience").map(
      ([name, years, url]): [string, string, string?] => {
        if (url && !link(url))
          errors.push(`About: link của ${name} cần bắt đầu bằng https://`);
        return url ? [name, years, url] : [name, years];
      },
    ),
    capabilities: need(lines(a.capabilities), "Capabilities"),
  });
  return { about, errors };
}

export function checkGallery(input: unknown): {
  gallery: ShotEntry[];
  errors: string[];
} {
  const errors: string[] = [];
  const seen = new Set<string>();
  const gallery = list(input).flatMap((raw, i): ShotEntry[] => {
    const s = obj(raw);
    const { text, colour } = reader(errors, "Gallery");
    const title = text(s.title, 80) ?? "";
    if (!title)
      errors.push(
        `Gallery: cột ${(i % 3) + 1}, ảnh thứ ${((i / 3) | 0) + 1} chưa có alt text`,
      );
    const image = img(s.image);
    const id = typeof s.live === "string" ? s.live : image?.src;
    // (the same one twice would be two cards of one name to the page)
    if (!id || seen.has(id)) return [];
    seen.add(id);
    if (typeof s.live === "string")
      return Object.hasOwn(LIVE, s.live) ? [{ live: s.live, title }] : [];
    const v = obj(s.video);
    const src = file(v.src, "/videos/");
    return [
      tidy({
        title,
        image: image as Img,
        video: src
          ? tidy({ src, bg: colour(v.bg) ?? "#14161a", full: v.full === true })
          : undefined,
        href: link(s.href),
      }),
    ];
  });
  if (gallery.length < SHOTS_MIN)
    errors.push(
      `Gallery cần ít nhất ${SHOTS_MIN} thẻ để tường ảnh kín màn hình`,
    );
  return { gallery, errors };
}

export function checkSettings(
  input: unknown,
  projects: Entry[],
): { settings: Settings; errors: string[] } {
  const errors: string[] = [];
  const s = obj(input);
  const { text } = reader(errors, "Settings");
  const need = <T>(v: T | undefined, what: string) => {
    if (!v) errors.push(`Settings: thiếu ${what}`);
    return v as T;
  };
  const icon = obj(s.icon);
  const tags: Tag[] = [];
  const add = (name: string | undefined, said?: string) => {
    if (name && !tags.some((t) => plain(t.name) === plain(name)))
      tags.push(tidy({ name, said }));
  };
  for (const t of list(s.tags).map(obj))
    add(text(t.name, 30), text(t.said, 40));
  // (whatever a project is tagged with is a tag)
  for (const p of projects) p.tags.forEach((t) => add(t));
  const pages: Settings["pages"] = {};
  for (const key of ["all", "about", "gallery"] as const) {
    const p = obj(obj(s.pages)[key]);
    const own = tidy({
      title: text(p.title, 100),
      description: text(p.description, 300),
    });
    if (Object.keys(own).length) pages[key] = own;
  }
  const { music, effects } = obj(s.sound);
  const volume = (v: unknown) =>
    typeof v === "number" && v >= 0 && v <= VOLUME_MAX ? Math.round(v) : 100;
  const own = EFFECTS.flatMap((name) => {
    const src = file(obj(obj(effects).files)[name], "/audio/");
    return src ? [[name, src]] : [];
  });
  const settings: Settings = {
    title: need(text(s.title, 100), "title"),
    name: need(text(s.name, 40), "tên sau tên dự án"),
    description: need(text(s.description, 300), "mô tả"),
    pages,
    icon: {
      main: need(file(icon.main, "/images/"), "favicon"),
      apple: need(file(icon.apple, "/images/"), "favicon"),
    },
    og: need(img(s.og), "ảnh khi gửi link"),
    email: need(text(s.email, 100), "email"),
    phone: need(text(s.phone, 40), "số điện thoại"),
    socials: list(s.socials).flatMap((r): [string, string][] => {
      const [name, url] = list(r).map((x) => text(x, 400));
      if (!name && !url) return [];
      if (!name || !link(url))
        errors.push(
          `Settings: ${name ?? url} cần đủ tên và link bắt đầu bằng https://`,
        );
      return [[name ?? "", url ?? ""]];
    }),
    tags,
    sound: {
      music: tidy({
        src: file(obj(music).src, "/audio/"),
        volume: volume(obj(music).volume),
      }),
      effects: tidy({
        volume: volume(obj(effects).volume),
        files: own.length ? Object.fromEntries(own) : undefined,
      }),
    },
  };
  if (
    settings.email &&
    !/^[^\s@"<>]+@[^\s@"<>]+\.[a-z]+$/i.test(settings.email)
  )
    errors.push("Settings: email chưa đúng");
  if (settings.phone && !/^[+\d][\d\s().-]+$/.test(settings.phone))
    errors.push("Settings: số điện thoại chỉ gồm số");
  return { settings, errors };
}
