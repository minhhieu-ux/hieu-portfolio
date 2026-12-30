import { foreign, gate } from "@/lib/studio/auth";
import { UPLOAD_MAX, type ImageSlot } from "@/lib/studio/guide";
import { makeIcon, makeImage, takeAudio, takeVideo } from "@/lib/studio/media";
import { store } from "@/lib/studio/store";

// One file, as the request's body; what it's for, in the address.
const IMAGES = [
  "desktop",
  "gallery",
  "shot",
  "poster",
  "still",
  "portrait",
  "share",
];
const FILMS = { video: "covers", reel: "gallery", clip: "work" } as const;

export async function POST(request: Request) {
  const no = foreign(request) ?? (await gate());
  if (no) return no;
  try {
    const q = new URL(request.url).searchParams;
    const slug = q.get("slug") ?? "";
    const slot = q.get("slot") ?? "";
    if (!/^[a-z0-9-]{1,60}$/.test(slug))
      throw new Error("Đặt tên dự án trước.");
    const data = Buffer.from(await request.arrayBuffer());
    if (!data.length || data.length > UPLOAD_MAX)
      throw new Error("File trống hoặc quá nặng.");
    if (Object.hasOwn(FILMS, slot)) {
      const path = takeVideo(
        data,
        FILMS[slot as keyof typeof FILMS],
        slug,
        q.get("mark") ?? "",
        q.get("size") ?? "",
      );
      return Response.json({ files: { [path]: await store().put(data) } });
    }
    if (slot === "sound") {
      const src = takeAudio(data, slug);
      const id = await store().put(data);
      return Response.json({ src, files: { [`public${src}`]: id } });
    }
    if (slot === "icon") {
      const { icon, files } = await makeIcon(data);
      const ids = await Promise.all(
        files.map(async ([p, b]) => [p, await store().put(b)]),
      );
      return Response.json({ icon, files: Object.fromEntries(ids) });
    }
    if (!IMAGES.includes(slot)) throw new Error("Sai loại ảnh.");
    const part = (k: string) => {
      const n = Number(q.get(k) ?? 0.5);
      return n >= 0 && n <= 1 ? n : 0.5;
    };
    const { files, ...made } = await makeImage(data, slot as ImageSlot, slug, {
      x: part("x"),
      y: part("y"),
    });
    const ids = await Promise.all(
      files.map(async ([p, b]) => [p, await store().put(b)]),
    );
    return Response.json({ ...made, files: Object.fromEntries(ids) });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "Có lỗi" },
      { status: 400 },
    );
  }
}
