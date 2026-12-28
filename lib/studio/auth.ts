import {
  createHash,
  createHmac,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { cookies, headers } from "next/headers";

// Who may use the studio: whoever knows STUDIO_PASSWORD (set on Vercel, never
// in the code). Signing in leaves a signed cookie for two weeks; changing the
// password signs every device out. On the computer the site is made on, with
// no password set, it's open, but only with `npm run dev`, which no other
// device can reach: a request's own word on where it's from can be forged.
const LIVE = process.env.NODE_ENV === "production";
const COOKIE = LIVE ? "__Host-studio" : "studio";
const DAYS = 14;
const MIN = 14; // letters in a password

const password = () => process.env.STUDIO_PASSWORD ?? "";
export const isSetUp = () => password().length >= MIN;

let key: { of: string; bytes: Buffer } | null = null;
const sign = (what: string) => {
  const of = password();
  if (key?.of !== of) key = { of, bytes: scryptSync(of, "studio-session", 32) };
  return createHmac("sha256", key.bytes).update(what).digest("hex");
};
const same = (a: string, b: string) => {
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(a), h(b));
};

const LOOP = /^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/;
async function atHome() {
  if (LIVE || process.env.STUDIO_LOCAL !== "1") return false;
  const h = await headers();
  const host = (h.get("host") ?? "").replace(/:\d+$/, "");
  const from = (h.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim());
  return (
    ["localhost", "127.0.0.1", "[::1]"].includes(host) &&
    from.every((ip) => LOOP.test(ip))
  );
}

/** Lets the request through, or says why not. */
export async function gate(): Promise<Response | null> {
  if (!isSetUp()) {
    if (await atHome()) return null;
    return Response.json({ error: "setup" }, { status: 503 });
  }
  const [until, mark] = (await cookies()).get(COOKIE)?.value.split(".") ?? [];
  if (until && mark && +until > Date.now() && same(mark, sign(until)))
    return null;
  return Response.json({ error: "login" }, { status: 401 });
}

/** Changes only come from the studio's own pages. */
export function foreign(request: Request) {
  const from = request.headers.get("origin");
  const ok =
    from &&
    URL.canParse(from) &&
    new URL(from).host === request.headers.get("host");
  return ok ? null : Response.json({ error: "Sai nguồn gửi" }, { status: 403 });
}

// Wrong guesses, per address: five in a quarter of an hour.
const tries = new Map<string, { n: number; until: number }>();
export async function signIn(guess: unknown) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "?";
  const now = Date.now();
  const t = tries.get(ip);
  const at = t && t.until > now ? t : { n: 0, until: now + 15 * 60_000 };
  if (at.n >= 5) return "Sai quá nhiều lần. Thử lại sau 15 phút.";
  at.n++;
  if (tries.size > 1000) tries.clear();
  tries.set(ip, at);
  await new Promise((r) => setTimeout(r, 600));
  if (typeof guess !== "string" || !isSetUp() || !same(guess, password()))
    return "Mật khẩu chưa đúng.";
  tries.delete(ip);
  const until = String(now + DAYS * 864e5);
  (await cookies()).set(COOKIE, `${until}.${sign(until)}`, {
    httpOnly: true,
    secure: LIVE,
    sameSite: "strict",
    path: "/",
    maxAge: DAYS * 86400,
  });
  return null;
}
export const signOut = async () =>
  void (await cookies()).set(COOKIE, "", {
    httpOnly: true,
    secure: LIVE,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
