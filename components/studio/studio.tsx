"use client";

import localFont from "next/font/local";
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { About } from "@/lib/about";
import type { ShotEntry } from "@/lib/shots";
import type { Settings } from "@/lib/settings";
import { slugify } from "@/lib/slug";
import type { Entry } from "@/lib/work";
import { AboutEditor } from "./about";
import {
  api,
  ApiError,
  onWork,
  uid,
  underWay,
  type Block,
  type Doc,
  type Files,
  type Item,
  type Loaded,
  type ShotItem,
} from "./api";
import { Editor } from "./editor";
import { List } from "./list";
import { SettingsEditor } from "./settings";
import { Shots } from "./shots";
import { Login, Middle, Setup } from "./login";
import {
  ask,
  Asking,
  Snack,
  ThemeButton,
  useTheme,
  bare,
  Icon,
  plainButton,
  primary,
  quiet,
  settled,
} from "./ui";
import "./m3.css";

// Roboto (SIL Open Font License), only loaded here. Two files (latin,
// Vietnamese letters), so no made-up fallback in between.
const roboto = localFont({
  src: "../../app/fonts/Roboto-latin.woff2",
  weight: "100 900",
  adjustFontFallback: false,
});
const robotoVi = localFont({
  src: "../../app/fonts/Roboto-vietnamese.woff2",
  weight: "100 900",
  adjustFontFallback: false,
});
const FONT = `${roboto.style.fontFamily}, ${robotoVi.style.fontFamily}, Arial, sans-serif`;

// The studio (/studio): the projects as a list, one of them open in the
// editor; the Gallery's wall; the About page; and a bar that puts every change on the site in one go. What's been
// changed is kept on this device until then.
const KEEP = "studio-draft";
const ASIDE = "studio-draft-old"; // of an earlier version, till it's decided on
type Tab = keyof Doc;
/** `parts`: what was changed in it (none said, in an old one: all of it). */
type Draft = Doc & { base: string; files: Files; parts?: Tab[] };
const TABS: [Tab, string][] = [
  ["projects", "Work"],
  ["about", "About"],
  ["gallery", "Gallery"],
  ["settings", "Settings"],
];
type Site = "" | "wait" | "live" | "failed" | "slow";

const text = (v: unknown) => JSON.stringify(v);
// To compare: whatever the order of its parts, and "empty" is "not there"
const print = (v: unknown): string =>
  JSON.stringify(v, (_, x) =>
    x && typeof x === "object" && !Array.isArray(x)
      ? Object.fromEntries(
          Object.entries(x)
            .filter(
              ([, y]) =>
                y !== undefined && y !== false && y !== "" && print(y) !== "{}",
            )
            .sort(([a], [b]) => (a < b ? -1 : 1)),
        )
      : x,
  );
// The part and the project that are open, in the address: Back goes back to the
// list, and a reload opens the same again.
const addressOf = (i: Item) => slugify(i.p.name) || i.id;
const goTo = (tab: Tab, i?: Item) =>
  window.history.pushState(
    null,
    "",
    i
      ? `/studio?project=${addressOf(i)}`
      : tab === "projects"
        ? "/studio"
        : `/studio?tab=${tab}`,
  );

const wrap = (projects: Entry[]): Item[] =>
  projects.map((p) => ({ id: uid(), p }));
const wall = (gallery: ShotEntry[]): ShotItem[] =>
  gallery.map((s) => ({ id: uid(), s }));
// (A draft from before the Gallery and About were here lacks them, and has
// its credits under four fixed labels; one from before the tags gets the
// site's)
const kept = (now: Doc, key = KEEP): Draft | null => {
  try {
    const d = JSON.parse(localStorage.getItem(key) ?? "null");
    if (!d) return null;
    // (the email, phone and profiles were in About, before Settings)
    const { email, phone, socials, ...about } = d.about ?? now.about;
    return {
      ...d,
      about,
      settings: d.settings
        ? // (one from before the pages had their own title, or the sounds)
          {
            pages: now.settings.pages,
            sound: now.settings.sound,
            ...d.settings,
          }
        : { ...now.settings, ...(email && { email, phone, socials }) },
      gallery: d.gallery ?? now.gallery,
      projects: d.projects.map((p: Entry) => ({
        ...p,
        tags: p.tags ?? now.projects.find((q) => q.name === p.name)?.tags ?? [],
        ...(p.credits &&
          !Array.isArray(p.credits) && {
            credits: Object.entries(p.credits),
          }),
      })),
    };
  } catch {
    return null;
  }
};
const forget = (key = KEEP) => {
  try {
    localStorage.removeItem(key);
  } catch {}
};
// Over the site as it is now, only what the draft had changed.
const over = (d: Draft, there: Doc): Doc =>
  d.parts
    ? { ...there, ...Object.fromEntries(d.parts.map((k) => [k, d[k]])) }
    : d;
const partsOf = (edited: Record<Tab, boolean>) =>
  (Object.keys(edited) as Tab[]).filter((k) => edited[k]);
/** One already waiting to be decided on keeps what this one hasn't changed. */
const putAside = (mine: Draft, before: Draft | null): Draft => {
  const d: Draft =
    before && mine.parts
      ? {
          ...before,
          ...over(mine, before),
          files: { ...before.files, ...mine.files },
          parts: before.parts && [...new Set([...before.parts, ...mine.parts])],
        }
      : mine;
  try {
    localStorage.setItem(ASIDE, text(d));
  } catch {}
  return d;
};

export function Studio() {
  const [phase, setPhase] = useState<
    "load" | "login" | "setup" | "on" | "elsewhere"
  >("load");
  const [trouble, setTrouble] = useState("");
  const [info, setInfo] = useState<Omit<Loaded, keyof Doc> | null>(null);
  const [site0, setServer] = useState<Doc | null>(null); // as it is there
  const [items, setItems] = useState<Item[]>([]);
  const [shots, setShots] = useState<ShotItem[]>([]);
  const [about, setAbout] = useState<About | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [tab, setTab] = useState<Tab>("projects");
  // Uploads the site may not have yet: where they'll be → what they are
  const [files, setFiles] = useState<Files>({});
  const [open, setOpen] = useState<string | null>(null);
  const [menu, setMenu] = useState(true); // the projects, under Work
  // Which project of the site each one was, should it be renamed
  const [origin, setOrigin] = useState<Record<string, string>>({});
  const [old, setOld] = useState<Draft | null>(null); // of an earlier version
  const [resumed, setResumed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [site, setSite] = useState<Site>("");
  const [commit, setCommit] = useState("");
  const scroll = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const listed = useRef(false); // came from the list
  const back = useRef(0); // the list's scroll, for coming back to it
  const sure = useRef<HTMLDialogElement>(null);

  const uploading = useSyncExternalStore(onWork, underWay, () => 0) > 0;

  const server = useMemo(() => site0?.projects ?? [], [site0]);
  const doc = useMemo<Doc | null>(
    () =>
      about &&
      settings && {
        projects: items.map((i) => i.p),
        about,
        gallery: shots.map((i) => i.s),
        settings,
      },
    [items, shots, about, settings],
  );
  const edited = useMemo(() => {
    const differs = (k: keyof Doc) =>
      !!doc && !!site0 && print(doc[k]) !== print(site0[k]);
    return {
      projects: differs("projects"),
      gallery: differs("gallery"),
      about: differs("about"),
      settings: differs("settings"),
    };
  }, [doc, site0]);
  const dirty = phase === "on" && Object.values(edited).some(Boolean);
  const show = useCallback((d: Doc) => {
    const made = wrap(d.projects);
    setItems(made);
    setShots(wall(d.gallery));
    setAbout(d.about);
    setSettings(d.settings);
    setOrigin(Object.fromEntries(made.map((i) => [i.id, i.p.name])));
    setOpen(null);
    return made;
  }, []);
  // What the address says is open
  const follow = useCallback((list: Item[]) => {
    const q = new URLSearchParams(window.location.search);
    const part = TABS.find(([t]) => t === q.get("tab"))?.[0] ?? "projects";
    const at = q.get("project");
    const item = at ? list.find((i) => addressOf(i) === at) : undefined;
    setTab(item ? "projects" : part);
    setOpen(item?.id ?? null);
    return item;
  }, []);

  // (A lost session, wherever it turns up, asks for the password again; what's
  // been changed stays)
  const failed = useCallback((e: unknown) => {
    const err = e as ApiError;
    if (err.message === "login") setPhase("login");
    else if (err.message === "setup") setPhase("setup");
    else return err.message;
    return "";
  }, []);

  const load = useCallback(async () => {
    try {
      const { projects, about, gallery, settings, ...rest } =
        await api<Loaded>();
      const there = { projects, about, gallery, settings };
      setServer(there);
      setInfo(rest);
      const mine = kept(there);
      const edited =
        mine &&
        print([mine.projects, mine.about, mine.gallery, mine.settings]) !==
          print([projects, about, gallery, settings]);
      if (edited && mine.base === rest.base) {
        follow(show(mine));
        setFiles(mine.files);
        setResumed(true);
      } else {
        follow(show(there));
        if (edited) putAside(mine, kept(there, ASIDE));
        forget();
      }
      setOld(kept(there, ASIDE));
      setPhase("on");
    } catch (e) {
      setTrouble(failed(e));
    }
  }, [failed, show, follow]);
  // One tab at a time, or each would write its draft over the other's. The
  // one opened last can take over: what was changed is in the draft.
  const release = useRef<(() => void) | null>(null);
  const hold = useCallback(
    (steal: boolean) => {
      if (!navigator.locks) return void load();
      navigator.locks
        .request(
          "studio",
          steal ? { steal: true } : { ifAvailable: true },
          (lock) => {
            if (!lock) return setPhase("elsewhere");
            void load();
            return new Promise<void>((done) => (release.current = done));
          },
        )
        .catch(() => setPhase("elsewhere"));
    },
    [load],
  );
  useEffect(() => {
    const t = setTimeout(() => hold(false));
    return () => {
      clearTimeout(t);
      release.current?.();
    };
  }, [hold]);
  useEffect(() => {
    const out = () => setPhase("login");
    window.addEventListener("studio-login", out);
    return () => window.removeEventListener("studio-login", out);
  }, []);

  // Kept on this device, so a closed tab or a flat battery loses nothing
  useEffect(() => {
    if (phase !== "on" || !info || !doc) return;
    if (!dirty) return forget();
    const t = setTimeout(() => {
      try {
        const draft: Draft = {
          base: info.base,
          ...doc,
          files,
          parts: partsOf(edited),
        };
        localStorage.setItem(KEEP, text(draft));
      } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [phase, info, dirty, doc, files, edited]);
  useEffect(() => {
    if (!dirty) return;
    const stay = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", stay);
    return () => window.removeEventListener("beforeunload", stay);
  }, [dirty]);

  // The open project, in view in the menu
  const row = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open && menu) row.current?.scrollIntoView({ block: "nearest" });
  }, [open, menu]);

  // The site rebuilds itself after a change: a minute or two
  useEffect(() => {
    if (!commit) return;
    let on = true;
    const since = Date.now();
    const look = async () => {
      const { state } = await api<{ state: string }>(
        `/status?commit=${commit}`,
      ).catch(() => ({ state: "wait" }));
      if (!on) return;
      if (state === "live" || state === "failed") return setSite(state);
      if (Date.now() - since > 10 * 60_000) return setSite("slow");
      t = setTimeout(look, 6000);
    };
    let t = setTimeout(look, 6000);
    return () => {
      on = false;
      clearTimeout(t);
    };
  }, [commit]);

  const names = useMemo(
    () => new Map(server.map((p) => [p.name, print(p)])),
    [server],
  );
  const nameWas = (i: Item) =>
    [origin[i.id], i.p.name].find((n) => names.has(n));
  const changed = useMemo(
    () =>
      new Set(
        items
          .filter((i) => names.get(i.p.name) !== print(i.p))
          .map((i) => i.id),
      ),
    [items, names],
  );

  const edit = (id: string, patch: (p: Entry) => Entry, added?: Files) => {
    setItems((all) =>
      all.map((i) => (i.id === id ? { ...i, p: patch(i.p) } : i)),
    );
    if (added) setFiles((f) => ({ ...f, ...added }));
  };
  const enter = (id: string) => {
    // (from the menu it may be another project, or another part, that's left)
    if (tab !== "projects") back.current = 0;
    else if (!open) back.current = scroll.current?.scrollTop ?? 0;
    setTab("projects");
    // (from the list, the arrow back is the browser's own)
    listed.current = tab === "projects" && !open;
    goTo(
      "projects",
      items.find((i) => i.id === id),
    );
    setOpen(id);
    scroll.current?.scrollTo(0, 0);
    requestAnimationFrame(() => heading.current?.focus());
  };
  const toList = (was: string | null) =>
    requestAnimationFrame(() => {
      scroll.current?.scrollTo(0, back.current);
      scroll.current
        ?.querySelector<HTMLElement>(`[data-open="${was}"]`)
        ?.focus({ preventScroll: true });
    });
  const leave = () => {
    if (listed.current) return window.history.back();
    goTo("projects");
    setOpen(null);
    toList(open);
  };
  useEffect(() => {
    const moved = () => {
      listed.current = false;
      if (follow(items)) scroll.current?.scrollTo(0, 0);
      else if (open) toList(open);
      else scroll.current?.scrollTo(0, 0);
    };
    window.addEventListener("popstate", moved);
    return () => window.removeEventListener("popstate", moved);
  }, [items, open, follow]);
  const add = () => {
    const id = uid();
    const p = {
      name: "",
      short: "",
      intro: "",
      year: new Date().getFullYear(),
      services: [],
      tags: [],
      credits: [["Designer", "Minh Hiếu"]],
      cover: {},
      tint: "#868686",
      og: "",
      gallery: [],
    } as unknown as Entry;
    setItems((all) => [...all, { id, p }]);
    back.current = scroll.current?.scrollHeight ?? 0;
    listed.current = true;
    goTo("projects", { id, p });
    setOpen(id);
    scroll.current?.scrollTo(0, 0);
    requestAnimationFrame(() => heading.current?.focus());
  };
  const remove = async (item: Item) => {
    const yes = await ask({
      title: `Xoá “${item.p.name || "dự án chưa có tên"}”?`,
      text: "Dự án sẽ biến mất khỏi web sau khi bạn đăng.",
      action: "Xoá",
    });
    if (!yes) return;
    setItems((all) => all.filter((i) => i.id !== item.id));
    leave();
  };

  const publish = async () => {
    if (!doc) return;
    sure.current?.close();
    settled(); // (a removed picture's file goes with this)
    setSaving(true);
    setError("");
    setSite("");
    setCommit("");
    // (what's changed while it's on its way stays as changed)
    const sent = { items, shots, about, settings, files };
    try {
      const res = await api<Doc & { commit: string; base: string }>("", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: text({ ...doc, base: info?.base, files }),
      });
      const { projects, gallery } = res;
      setServer({
        projects,
        about: res.about,
        gallery,
        settings: res.settings,
      });
      setInfo((i) => i && { ...i, base: res.base });
      const went = new Map(sent.items.map((i, k) => [i, projects[k]]));
      setItems((all) =>
        all.map((i) => {
          const p = went.get(i);
          return p ? { ...i, p } : i;
        }),
      );
      setOrigin(
        Object.fromEntries(sent.items.map((i, k) => [i.id, projects[k].name])),
      );
      setShots((now) =>
        now !== sent.shots
          ? now
          : gallery.length === now.length
            ? now.map((o, k) => ({ ...o, s: gallery[k] }))
            : wall(gallery),
      );
      setAbout((now) => (now === sent.about ? res.about : now));
      setSettings((now) => (now === sent.settings ? res.settings : now));
      setResumed(false);
      if (res.commit) {
        setSite("wait");
        setCommit(res.commit);
      } else {
        setSite("live");
        // (in the project folder now)
        if (info?.local)
          setFiles((now) =>
            Object.fromEntries(
              Object.entries(now).filter(([p, id]) => sent.files[p] !== id),
            ),
          );
      }
    } catch (e) {
      if ((e as ApiError).status === 409) {
        // Changed from elsewhere meanwhile: what's here is offered back
        const mine = { base: "", ...doc, files, parts: partsOf(edited) };
        const fresh = await api<Loaded>().catch(() => null);
        if (fresh) {
          const { projects, about, gallery, settings, ...rest } = fresh;
          const there = { projects, about, gallery, settings };
          setServer(there);
          setInfo(rest);
          // (or it's this very change, and only the answer got lost)
          if (print(there) === print(doc)) setSite("wait");
          else {
            setOld(putAside(mine, old));
            follow(show(there));
          }
        } else setError("Không có mạng. Thử lại sau.");
      } else setError(failed(e));
    }
    setSaving(false);
  };

  if (phase === "login")
    return (
      <Shell ref={scroll}>
        {/* (signing in again mid-way goes on where it was) */}
        <Login onIn={() => (info ? setPhase("on") : void load())} />
      </Shell>
    );
  if (phase === "elsewhere")
    return (
      <Shell ref={scroll}>
        <Middle>
          <h1 className="text-[24px] leading-8">Studio đang mở ở tab khác</h1>
          <button
            type="button"
            className={`${primary} mt-6`}
            onClick={() => {
              setPhase("load");
              hold(true);
            }}
          >
            Dùng ở tab này
          </button>
        </Middle>
      </Shell>
    );
  if (phase === "setup")
    return (
      <Shell ref={scroll}>
        <Setup />
      </Shell>
    );
  if (phase === "load" || !info || !about || !settings || !site0)
    return (
      <Shell ref={scroll}>
        <Middle>
          {trouble ? (
            <div className="flex flex-col gap-4">
              <p className="text-[14px] leading-[1.5]">{trouble}</p>
              <button
                type="button"
                className={primary}
                onClick={() => {
                  setTrouble("");
                  void load();
                }}
              >
                Thử lại
              </button>
            </div>
          ) : (
            <p className="text-[14px] text-(--md-on-surface-variant)">
              Đang mở…
            </p>
          )}
        </Middle>
      </Shell>
    );

  const item =
    tab === "projects" ? items.find((i) => i.id === open) : undefined;
  const taken = new Set(
    items.flatMap((i) =>
      i.p.gallery.filter((g) => !("img" in g)).map((g) => text(g)),
    ),
  );
  const tags = settings.tags.map((t) => t.name);
  // (renamed, or gone, on every project too)
  const retag = (from: string, to?: string) => {
    setSettings(
      (s) =>
        s && {
          ...s,
          tags: s.tags.flatMap((t) =>
            t.name !== from ? [t] : to ? [{ ...t, name: to }] : [],
          ),
        },
    );
    setItems((all) =>
      all.map((i) =>
        i.p.tags?.includes(from)
          ? {
              ...i,
              p: {
                ...i.p,
                tags: i.p.tags.flatMap((t) =>
                  t !== from ? [t] : to ? [to] : [],
                ),
              },
            }
          : i,
      ),
    );
  };
  const free: Block[] = info.blocks.filter((b) => !taken.has(text(b)));
  const out = !info.local && info.locked;
  const leaveStudio = async () => {
    await api("/login", { method: "DELETE" }).catch(() => {});
    setPhase("login");
  };
  const verb = info.local ? "Lưu" : "Đăng lên web";
  const gone = server.filter(
    (p) => !items.some((i) => i.p.name === p.name || origin[i.id] === p.name),
  );

  return (
    <Shell ref={scroll}>
      <header className="sticky top-0 z-10 bg-(--md-low)">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-2 px-4 md:px-6">
          <h1
            className={`md:w-[216px] md:pl-4 lg:w-[272px] ${item ? "max-md:hidden" : ""}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- an svg */}
            <img
              src="/images/logo.svg"
              alt="Studio"
              className="m3-logo h-6 w-auto"
            />
          </h1>
          {item && (
            <>
              <button
                type="button"
                className={bare}
                onClick={leave}
                aria-label="Về danh sách"
              >
                <Icon name="back" />
              </button>
              <h2
                ref={heading}
                tabIndex={-1}
                className="min-w-0 truncate text-[22px] leading-7 outline-none"
              >
                {item.p.name || "Dự án chưa có tên"}
              </h2>
            </>
          )}
          <span className="min-w-0 flex-1 truncate text-right text-[12px] tracking-[0.4px] text-(--md-on-surface-variant) max-sm:invisible">
            {dirty ? "Có thay đổi chưa đăng, đã giữ trên máy này" : ""}
          </span>
          <ThemeButton />
          {out && !item && (
            <button
              type="button"
              className={`${bare} md:hidden`}
              aria-label="Đăng xuất"
              onClick={leaveStudio}
            >
              <Icon name="logout" size={24} />
            </button>
          )}
          <button
            type="button"
            className={`${primary} `}
            disabled={!dirty || saving || uploading}
            onClick={() =>
              info.local ? void publish() : sure.current?.showModal()
            }
          >
            {saving ? "Đang gửi…" : uploading ? "Đang tải…" : verb}
          </button>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] px-4 pt-2 pb-28 md:grid-cols-[200px_minmax(0,1fr)] md:gap-6 md:px-6 lg:grid-cols-[256px_minmax(0,1fr)]">
        {/* A drawer down the left; on phones the bar at the foot, away while a
            project's open */}
        <nav
          aria-label="Phần"
          className={`flex max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-10 max-md:bg-(--md-container) max-md:pb-[env(safe-area-inset-bottom)] md:sticky md:top-18 md:max-h-[calc(100dvh-88px)] md:flex-col md:self-start ${item ? "max-md:hidden" : ""}`}
        >
          {TABS.map(([t, label]) => {
            const on = tab === t;
            return (
              <Fragment key={t}>
                <div className="relative max-md:flex-1 md:shrink-0">
                  <button
                    type="button"
                    aria-current={!on ? undefined : item ? "true" : "page"}
                    className={`group flex w-full cursor-pointer items-center font-medium max-md:h-16 max-md:flex-col max-md:justify-center max-md:gap-1 max-md:text-[12px] max-md:leading-4 max-md:tracking-[0.5px] max-md:outline-offset-[-3px]! m3-state md:h-12 md:gap-3 md:rounded-3xl md:px-4 md:text-[14px] md:leading-5 md:tracking-[0.1px] ${on ? "text-(--md-on-secondary-container) md:bg-(--md-secondary-container)" : "text-(--md-on-surface-variant)"} ${t === "projects" ? "md:pr-14" : ""}`}
                    onClick={() => {
                      if (on) return item && leave();
                      goTo(t);
                      setOpen(null);
                      setTab(t);
                      scroll.current?.scrollTo(0, 0);
                    }}
                  >
                    <span
                      className={`max-md:grid max-md:h-8 max-md:w-14 max-md:place-items-center max-md:rounded-2xl ${on ? "max-md:bg-(--md-secondary-container)" : ""}`}
                    >
                      <Icon name={t} size={24} filled={on} />
                    </span>
                    {label}
                    {edited[t] && (
                      <>
                        <span
                          aria-hidden
                          className="size-1.5 rounded-full bg-(--md-error) max-md:absolute max-md:top-2.5 max-md:left-[calc(50%+10px)] md:ml-auto"
                        />
                        <span className="sr-only">, vừa sửa</span>
                      </>
                    )}
                  </button>
                  {t === "projects" && (
                    <button
                      type="button"
                      aria-expanded={menu}
                      aria-controls="studio-projects"
                      aria-label="Các dự án"
                      className={`${bare} absolute! inset-y-1 right-1 max-md:hidden!`}
                      onClick={() => setMenu(!menu)}
                    >
                      <span
                        className={`transition-transform ${menu ? "rotate-180" : ""}`}
                      >
                        <Icon name="chevron" size={24} />
                      </span>
                    </button>
                  )}
                </div>
                {t === "projects" && (
                  <ul
                    id="studio-projects"
                    hidden={!menu}
                    className="min-h-24 overflow-y-auto overscroll-contain py-1 max-md:hidden"
                  >
                    {items.map((i) => {
                      const here = i.id === item?.id;
                      return (
                        <li key={i.id}>
                          <button
                            ref={here ? row : undefined}
                            type="button"
                            aria-current={here ? "page" : undefined}
                            className={`m3-state flex h-8 w-full items-center gap-2 rounded-2xl pr-4 pl-13 text-left text-[14px] leading-5 tracking-[0.25px] outline-offset-[-3px]! ${here ? "bg-(--md-highest) font-medium" : "text-(--md-on-surface-variant)"}`}
                            onClick={() => !here && enter(i.id)}
                          >
                            <span className="truncate">
                              {i.p.name || "Dự án chưa có tên"}
                            </span>
                            {changed.has(i.id) && (
                              <>
                                <span
                                  aria-hidden
                                  className="ml-auto size-1.5 shrink-0 rounded-full bg-(--md-error)"
                                />
                                <span className="sr-only">, vừa sửa</span>
                              </>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Fragment>
            );
          })}
          {out && (
            <div className="shrink-0 border-t border-(--md-outline-variant) max-md:hidden md:mt-2 md:pt-2">
              <button
                type="button"
                className="m3-state flex h-12 w-full items-center gap-3 rounded-3xl px-4 text-[14px] leading-5 font-medium tracking-[0.1px] text-(--md-on-surface-variant)"
                onClick={leaveStudio}
              >
                <Icon name="logout" size={24} />
                Đăng xuất
              </button>
            </div>
          )}
        </nav>
        <main className="flex min-w-0 flex-col gap-3">
          {info.local && (
            <Notice>
              Bạn đang sửa trên máy làm web: “Lưu” chỉ ghi vào thư mục dự án,
              web thật chưa đổi.
            </Notice>
          )}
          {error && (
            <div
              role="alert"
              className="sticky top-16 z-[5] flex max-h-[50dvh] items-start gap-2 overflow-y-auto rounded-xl bg-(--md-error-container) py-2 pr-2 pl-4 text-[14px] leading-5 text-(--md-on-error-container) shadow-[0_2px_6px_2px_rgb(0_0_0/0.15)]"
            >
              <span className="flex-1 py-2.5 whitespace-pre-line">{error}</span>
              <button
                type="button"
                className={bare}
                aria-label="Đóng"
                onClick={() => setError("")}
              >
                <Icon name="x" />
              </button>
            </div>
          )}
          {site && !dirty && (
            <Notice bad={site === "failed"} good={site === "live"}>
              {
                {
                  wait: "Đã gửi. Web đang dựng lại, thường mất 1–2 phút. Bạn có thể đóng trang này.",
                  live: info.local
                    ? "Đã lưu vào thư mục dự án."
                    : "Web đã cập nhật.",
                  failed:
                    "Vercel dựng web không thành công, web vẫn giữ bản cũ. Xem lý do trong Vercel, mục Deployments.",
                  slow: "Đã gửi, nhưng chưa thấy web dựng xong. Xem trong Vercel, mục Deployments.",
                }[site]
              }
            </Notice>
          )}
          {old && (
            <Notice bad>
              <p>
                Web đã được sửa từ nơi khác, sau khi bạn bắt đầu bản nháp trên
                máy này. Dưới đây là bản trên web.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  className={quiet}
                  onClick={async () => {
                    if (
                      dirty &&
                      !(await ask({
                        title: "Thay bằng bản nháp cũ?",
                        text: "Những gì vừa sửa bên dưới sẽ mất.",
                        action: "Thay",
                      }))
                    )
                      return;
                    follow(show(over(old, site0)));
                    setFiles(old.files);
                    setOld(null);
                    forget(ASIDE);
                  }}
                >
                  Dùng bản nháp của tôi, thay bản trên web
                </button>
                <button
                  type="button"
                  className={quiet}
                  onClick={async () => {
                    if (!(await ask({ title: "Bỏ bản nháp?", action: "Bỏ" })))
                      return;
                    setOld(null);
                    forget(ASIDE);
                  }}
                >
                  Bỏ bản nháp
                </button>
              </div>
            </Notice>
          )}
          {dirty && !item && !old && (
            <Notice>
              <div className="flex flex-wrap items-center justify-between gap-3">
                {resumed
                  ? "Đã mở lại phần bạn sửa dở lần trước."
                  : "Có thay đổi chưa đăng."}
                <button
                  type="button"
                  className={quiet}
                  onClick={async () => {
                    const yes = await ask({
                      title: "Bỏ mọi thay đổi chưa đăng?",
                      action: "Bỏ",
                    });
                    if (!yes) return;
                    show(site0);
                    setFiles({});
                    setResumed(false);
                  }}
                >
                  Bỏ thay đổi
                </button>
              </div>
            </Notice>
          )}

          {tab === "gallery" ? (
            <Shots
              items={shots}
              files={files}
              lives={info.lives}
              onItems={(change, added) => {
                setShots(change);
                if (added) setFiles((f) => ({ ...f, ...added }));
              }}
            />
          ) : tab === "about" ? (
            <AboutEditor
              about={about}
              files={files}
              onChange={(part, added) => {
                setAbout((a) => a && { ...a, ...part });
                if (added) setFiles((f) => ({ ...f, ...added }));
              }}
            />
          ) : tab === "settings" ? (
            <SettingsEditor
              settings={settings}
              projects={items.map((i) => i.p)}
              files={files}
              onChange={(part, added) => {
                setSettings(
                  (s) =>
                    s && {
                      ...s,
                      ...(typeof part === "function" ? part(s) : part),
                    },
                );
                if (added) setFiles((f) => ({ ...f, ...added }));
              }}
              onTag={retag}
            />
          ) : item ? (
            <Editor
              key={item.id}
              p={item.p}
              was={nameWas(item)}
              others={items
                .filter((i) => i !== item)
                .map((i) => slugify(i.p.name))}
              files={files}
              blocks={free}
              tags={tags}
              onNewTag={(name) =>
                setSettings((s) => s && { ...s, tags: [...s.tags, { name }] })
              }
              onChange={(patch, added) => edit(item.id, patch, added)}
              onRemove={() => void remove(item)}
            />
          ) : (
            <>
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[24px] leading-8">{items.length} dự án</h2>
                <button type="button" className={quiet} onClick={add}>
                  <Icon name="plus" /> Thêm dự án
                </button>
              </div>
              <List
                items={items}
                files={files}
                changed={changed}
                onOpen={enter}
                onOrder={setItems}
              />
            </>
          )}
        </main>
      </div>

      <dialog
        ref={sure}
        aria-label={verb}
        className="m3-dialog w-[min(440px,calc(100vw-48px))]"
      >
        <h2 className="text-[24px] leading-8">Đăng lên web?</h2>
        <ul className="mt-4 flex list-disc flex-col gap-1 pl-4 text-[14px] leading-5 text-(--md-on-surface-variant)">
          {items
            .filter((i) => changed.has(i.id))
            .map((i) => (
              <li key={i.id}>
                {nameWas(i) ? "Sửa" : "Thêm"} {i.p.name || "dự án chưa có tên"}
              </li>
            ))}
          {gone.map((p) => (
            <li key={p.name}>Xoá {p.name}</li>
          ))}
          {edited.projects && !changed.size && !gone.length && (
            <li>Đổi thứ tự dự án</li>
          )}
          {edited.gallery && <li>Sửa Gallery ({shots.length} thẻ)</li>}
          {edited.about && <li>Sửa trang About</li>}
          {edited.settings && <li>Sửa Settings</li>}
        </ul>
        <p className="mt-4 text-[14px] leading-5 text-(--md-on-surface-variant)">
          Mọi người sẽ thấy sau 1–2 phút.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            className={plainButton}
            onClick={() => sure.current?.close()}
          >
            Huỷ
          </button>
          <button type="button" className={primary} onClick={publish}>
            Đăng
          </button>
        </div>
      </dialog>
    </Shell>
  );
}

function Notice({
  bad,
  good,
  children,
}: {
  bad?: boolean;
  good?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      role="status"
      className={`rounded-xl px-4 py-3 text-[14px] leading-5 ${bad ? "bg-(--md-error-container) text-(--md-on-error-container)" : good ? "bg-(--md-good) text-(--md-on-good)" : "bg-(--md-container)"}`}
    >
      {children}
    </div>
  );
}

// (The site's own page never scrolls — app/globals.css — so this does)
function Shell({
  ref,
  children,
}: {
  ref: React.Ref<HTMLDivElement>;
  children: React.ReactNode;
}) {
  return (
    <div
      ref={ref}
      lang="vi"
      data-theme={useTheme()}
      // (a file dropped beside its place would open in the tab's stead)
      onDragOver={(e) => {
        if (e.defaultPrevented || !e.dataTransfer.types.includes("Files"))
          return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "none";
      }}
      className="m3 h-dvh overflow-y-auto overscroll-contain"
      style={{ fontFamily: FONT }}
    >
      {children}
      <Asking />
      <Snack />
    </div>
  );
}
