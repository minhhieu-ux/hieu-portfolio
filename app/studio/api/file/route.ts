import { gate } from "@/lib/studio/auth";
import { store } from "@/lib/studio/store";

// A file that isn't on the site yet, for the studio to show or play: by its
// blob.
const TYPES: Record<string, string> = {
  webp: "image/webp",
  jpg: "image/jpeg",
  png: "image/png",
  svg: "image/svg+xml",
  mp4: "video/mp4",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
};
export async function GET(request: Request) {
  const no = await gate();
  if (no) return no;
  const q = new URL(request.url).searchParams;
  const type = TYPES[q.get("as") ?? ""];
  if (!type) return new Response(null, { status: 404 });
  try {
    const data = await store().blob(q.get("id") ?? "");
    return new Response(new Uint8Array(data), {
      headers: {
        "content-type": type,
        "x-content-type-options": "nosniff",
        // (an svg opened by itself runs nothing)
        "content-security-policy":
          "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        "cache-control": "private, max-age=86400, immutable",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
