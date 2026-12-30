import { createHash } from "node:crypto";
import { access, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

// Where the studio reads and writes. On the web: the site's own GitHub
// repository, through its API. An upload waits there as a loose blob; going
// live makes one commit of everything, and Vercel then rebuilds the site. On
// the computer the site is made on: the project folder itself.

/** What the studio edits, one file each. */
export const CONTENT = {
  projects: "content/projects.json",
  about: "content/about.json",
  gallery: "content/gallery.json",
  settings: "content/settings.json",
} as const;
export type Name = keyof typeof CONTENT;
export type Texts = Record<Name, string>;
const NAMES = Object.keys(CONTENT) as Name[];
const every = <T>(of: (n: Name) => Promise<T>) =>
  Promise.all(NAMES.map(async (n) => [n, await of(n)] as const)).then(
    (all) => Object.fromEntries(all) as Record<Name, T>,
  );
/** Files the studio made (their names end in a fingerprint): the only ones it
 *  may write, or take away once nothing uses them. */
export const OWN =
  /^public\/(images\/work\/[a-z0-9-]+|images\/og|images\/shots|images\/about|images\/site|audio|videos\/covers|videos\/gallery|videos\/work)\/[a-z0-9-]+-[0-9a-f]{10}(-(1920|1280|960|800))?\.(webp|jpg|mp4|svg|png|mp3|m4a)$/;
/** The one file that keeps its name: made with every new icon. */
export const FAVICON = "public/favicon.ico";
const ID = /^[0-9a-f]{40}$/;

export type Files = Record<string, string>; // path → blob
export class Clash extends Error {}

type Store = {
  local: boolean;
  /** Everything as it is now, and which version that is. */
  read(): Promise<{ texts: Texts; base: string }>;
  put(bytes: Buffer): Promise<string>;
  blob(id: string): Promise<Buffer>;
  file(path: string): Promise<Buffer>;
  has(path: string): Promise<boolean>;
  publish(
    texts: Partial<Texts>, // the changed ones
    base: string,
    add: Files,
    drop: string[],
    note: string,
  ): Promise<{ commit: string; base: string }>; // the version it is then
  /** How far the site is in taking a change over. */
  status(commit: string): Promise<"wait" | "live" | "failed" | "unknown">;
};

// As git names a blob, so both stores speak of the same thing
const nameOf = (b: Buffer) =>
  createHash("sha1").update(`blob ${b.length}\0`).update(b).digest("hex");
const baseWith = (base: string, texts: Partial<Texts>) => {
  const was = base.split(".");
  return NAMES.map((n, i) => {
    const t = texts[n];
    return t === undefined ? was[i] : nameOf(Buffer.from(t));
  }).join(".");
};

// --- GitHub ----------------------------------------------------------------

const REPO = process.env.STUDIO_REPO ?? "minhhieu-ux/hieu-portfolio";
const BRANCH = process.env.STUDIO_BRANCH ?? "main";

async function gh<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(`https://api.github.com/repos/${REPO}/${url}`, {
    method,
    cache: "no-store",
    headers: {
      authorization: `Bearer ${process.env.STUDIO_GITHUB_TOKEN}`,
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      "user-agent": "portfolio-studio",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  // (only moving the branch on can fail because someone else just did)
  if (method === "PATCH" && (res.status === 409 || res.status === 422))
    throw new Clash();
  if (url === "git/trees" && res.status === 422)
    throw new Error(
      "GitHub không còn giữ file đã tải lên. Hãy tải lại ảnh, video mới thêm rồi đăng.",
    );
  if (res.status === 401 || res.status === 403)
    throw new Error("GitHub không nhận khoá (hết hạn hoặc thiếu quyền).");
  if (!res.ok) throw new Error(`GitHub trả lỗi ${res.status}.`);
  return res.json() as Promise<T>;
}
type Content = { sha: string; content: string };
const bytes = (c: { content: string }) => Buffer.from(c.content, "base64");
const blobOf = async (id: string) => {
  if (!ID.test(id)) throw new Error("Sai mã file.");
  return bytes(await gh<Content>(`git/blobs/${id}`));
};

const readAt = async (ref: string) => {
  const got = await every((n) =>
    gh<Content>(`contents/${CONTENT[n]}?ref=${ref}`),
  );
  return {
    texts: await every(async (n) => bytes(got[n]).toString("utf8")),
    base: NAMES.map((n) => got[n].sha).join("."),
  };
};
const headOf = async () =>
  (await gh<{ object: { sha: string } }>(`git/ref/heads/${BRANCH}`)).object.sha;

const github: Store = {
  local: false,
  // (all of one commit, not of whatever's newest at each request)
  read: async () => readAt(await headOf()),
  async put(data) {
    const { sha } = await gh<{ sha: string }>("git/blobs", "POST", {
      content: data.toString("base64"),
      encoding: "base64",
    });
    return sha;
  },
  blob: blobOf,
  async file(p) {
    // (by blob: the contents API stops at 1 MB)
    const { sha } = await gh<Content>(
      `contents/${p.split("/").map(encodeURIComponent).join("/")}?ref=${BRANCH}`,
    );
    return blobOf(sha);
  },
  has: (p) =>
    gh(`contents/${p}?ref=${BRANCH}`).then(
      () => true,
      () => false,
    ),
  async publish(texts, base, add, drop, note) {
    const head = await headOf();
    const [now, commit] = await Promise.all([
      readAt(head),
      gh<{ tree: { sha: string } }>(`git/commits/${head}`),
    ]);
    if (now.base !== base) throw new Clash();
    const at = { mode: "100644", type: "blob" };
    // Only what's really there can be taken away
    const gone = (
      await Promise.all(
        drop.map((p) =>
          gh(`contents/${p}?ref=${head}`).then(
            () => p,
            () => null,
          ),
        ),
      )
    ).filter((p) => p !== null);
    const tree = await gh<{ sha: string }>("git/trees", "POST", {
      base_tree: commit.tree.sha,
      tree: [
        ...Object.entries(texts).map(([n, content]) => ({
          path: CONTENT[n as Name],
          ...at,
          content,
        })),
        ...Object.entries(add).map(([p, sha]) => ({ path: p, ...at, sha })),
        ...gone.map((p) => ({ path: p, ...at, sha: null })),
      ],
    });
    const made = await gh<{ sha: string }>("git/commits", "POST", {
      message: note,
      tree: tree.sha,
      parents: [head],
    });
    await gh(`git/refs/heads/${BRANCH}`, "PATCH", { sha: made.sha });
    return { commit: made.sha, base: baseWith(base, texts) };
  },
  async status(commit) {
    if (!ID.test(commit)) return "unknown";
    const { state } = await gh<{
      state: string;
    }>(`commits/${commit}/status`);
    if (state === "success") return "live";
    if (state === "pending") return "wait";
    return "failed";
  },
};

// --- The project folder ----------------------------------------------------

// (Left out of what the bundler follows, or the whole project would be packed
// along with the function on Vercel)
const at = (...p: string[]) =>
  path.join(/* turbopackIgnore: true */ process.cwd(), ...p);
const local: Store = {
  local: true,
  async read() {
    const got = await every((n) => readFile(at(CONTENT[n])));
    return {
      texts: await every(async (n) => got[n].toString("utf8")),
      base: NAMES.map((n) => nameOf(got[n])).join("."),
    };
  },
  async put(b) {
    const id = nameOf(b);
    await mkdir(at(".studio"), { recursive: true });
    await writeFile(at(".studio", id), b);
    return id;
  },
  async blob(id) {
    if (!ID.test(id)) throw new Error("Sai mã file.");
    return readFile(at(".studio", id));
  },
  file: (p) => readFile(at(p)),
  has: (p) =>
    access(at(p)).then(
      () => true,
      () => false,
    ),
  async publish(texts, base, add, drop) {
    if ((await local.read()).base !== base) throw new Clash();
    for (const [p, id] of Object.entries(add)) {
      await mkdir(path.dirname(at(p)), { recursive: true });
      await writeFile(at(p), await local.blob(id));
    }
    for (const [n, text] of Object.entries(texts))
      await writeFile(at(CONTENT[n as Name]), text);
    // Kept aside, out of git, rather than thrown away
    for (const p of drop) {
      const to = at(".image-originals/studio-removed", p);
      await mkdir(path.dirname(to), { recursive: true });
      await rename(at(p), to).catch(() => {});
    }
    return { commit: "", base: baseWith(base, texts) };
  },
  status: async () => "live",
};

export const store = (): Store =>
  process.env.NODE_ENV === "production" || process.env.STUDIO_REPO
    ? github
    : local;
export const ready = () => store().local || !!process.env.STUDIO_GITHUB_TOKEN;
