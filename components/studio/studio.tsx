"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { About } from "@/lib/about";
import type { ShotEntry } from "@/lib/shots";
import type { Entry } from "@/lib/work";
import { AboutEditor } from "./about";
import {
  api,
  ApiError,
  uid,
  type Block,
  type Doc,
  type Files,
  type Item,
  type Loaded,
  type ShotItem,
} from "./api";
import { Editor } from "./editor";
import { List } from "./list";
import { Shots } from "./shots";
import { Login, Middle, Setup } from "./login";
import { bare, Icon, primary, quiet } from "./ui";

// The studio (/studio): the projects as a list, one of them open in the
// editor; the Gallery's wall; the About page; and a bar that puts every change on the site in one go. What's been
// changed is kept on this device until then.
const KEEP = "studio-draft";
type Draft = Doc & { base: string; files: Files };
type Tab = "projects" | "gallery" | "about";
const TABS: [Tab, string][] = [
  ["projects", "Work"],
  ["about", "About"],
  ["gallery", "Gallery"],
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
const wrap = (projects: Entry[]): Item[] =>
  projects.map((p) => ({ id: uid(), p }));
const wall = (gallery: ShotEntry[]): ShotItem[] =>
  gallery.map((s) => ({ id: uid(), s }));
// (A draft from before the Gallery and About were here lacks them, and has
// its credits under four fixed labels)
const kept = (now: Doc): Draft | null => {
  try {
    const d = JSON.parse(localStorage.getItem(KEEP) ?? "null");
    if (!d) return null;
    return {
      ...d,
      about: d.about ?? now.about,
      gallery: d.gallery ?? now.gallery,
      projects: d.projects.map((p: Entry) =>
        p.credits && !Array.isArray(p.credits)
          ? { ...p, credits: Object.entries(p.credits) }
          : p,
      ),
    };
  } catch {
    return null;
  }
};
const forget = () => {
  try {
    localStorage.removeItem(KEEP);
  } catch {}
};

export function Studio() {
  const [phase, setPhase] = useState<"load" | "login" | "setup" | "on">("load");
  const [trouble, setTrouble] = useState("");
  const [info, setInfo] = useState<Omit<Loaded, keyof Doc> | null>(null);
  const [site0, setServer] = useState<Doc | null>(null); // as it is there
  const [items, setItems] = useState<Item[]>([]);
  const [shots, setShots] = useState<ShotItem[]>([]);
  const [about, setAbout] = useState<About | null>(null);
  const [tab, setTab] = useState<Tab>("projects");
  // Uploads the site may not have yet: where they'll be → what they are
  const [files, setFiles] = useState<Files>({});
  const [open, setOpen] = useState<string | null>(null);
  // Which project of the site each one was, should it be renamed
  const [origin, setOrigin] = useState<Record<string, string>>({});
  const [old, setOld] = useState<Draft | null>(null); // of an earlier version
  const [resumed, setResumed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [site, setSite] = useState<Site>("");
  const [commit, setCommit] = useState("");
  const scroll = useRef<HTMLDivElement>(null);
  const back = useRef(0); // the list's scroll, for coming back to it
  const ask = useRef<HTMLDialogElement>(null);

  const server = useMemo(() => site0?.projects ?? [], [site0]);
  const doc = useMemo<Doc | null>(
    () =>
      about && {
        projects: items.map((i) => i.p),
        about,
        gallery: shots.map((i) => i.s),
      },
    [items, shots, about],
  );
  const edited = useMemo(() => {
    const differs = (k: keyof Doc) =>
      !!doc && !!site0 && print(doc[k]) !== print(site0[k]);
    return {
      projects: differs("projects"),
      gallery: differs("gallery"),
      about: differs("about"),
    };
  }, [doc, site0]);
  const dirty =
    phase === "on" && (edited.projects || edited.gallery || edited.about);
  const show = useCallback((d: Doc) => {
    setItems(wrap(d.projects));
    setShots(wall(d.gallery));
    setAbout(d.about);
    setOrigin({});
    setOpen(null);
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
      const { projects, about, gallery, ...rest } = await api<Loaded>();
      const there = { projects, about, gallery };
      setServer(there);
      setInfo(rest);
      const mine = kept(there);
      const edited =
        mine &&
        print([mine.projects, mine.about, mine.gallery]) !==
          print([projects, about, gallery]);
      if (edited && mine.base === rest.base) {
        show(mine);
        setFiles(mine.files);
        setResumed(true);
      } else {
        show(there);
        if (edited) setOld(mine);
        else forget();
      }
      setPhase("on");
    } catch (e) {
      setTrouble(failed(e));
    }
  }, [failed, show]);
  useEffect(() => {
    const t = setTimeout(load);
    return () => clearTimeout(t);
  }, [load]);

  // Kept on this device, so a closed tab or a flat battery loses nothing
  useEffect(() => {
    if (phase !== "on" || !info || !doc || old) return;
    if (!dirty) return forget();
    const t = setTimeout(() => {
      try {
        const draft: Draft = {
          base: info.base,
          ...doc,
          files,
        };
        localStorage.setItem(KEEP, text(draft));
      } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [phase, info, old, dirty, doc, files]);
  useEffect(() => {
    if (!dirty) return;
    const stay = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", stay);
    return () => window.removeEventListener("beforeunload", stay);
  }, [dirty]);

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
    origin[i.id] ?? (names.has(i.p.name) ? i.p.name : undefined);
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
    back.current = scroll.current?.scrollTop ?? 0;
    const item = items.find((i) => i.id === id);
    if (item && names.has(item.p.name) && !origin[id])
      setOrigin((o) => ({ ...o, [id]: item.p.name }));
    setOpen(id);
    scroll.current?.scrollTo(0, 0);
  };
  const leave = () => {
    setOpen(null);
    requestAnimationFrame(() => scroll.current?.scrollTo(0, back.current));
  };
  const add = () => {
    const id = uid();
    const p = {
      name: "",
      short: "",
      intro: "",
      year: new Date().getFullYear(),
      services: [],
      credits: [["Designer", "Minh Hiếu"]],
      cover: {},
      tint: "#868686",
      og: "",
      gallery: [],
    } as unknown as Entry;
    setItems((all) => [...all, { id, p }]);
    back.current = scroll.current?.scrollHeight ?? 0;
    setOpen(id);
    scroll.current?.scrollTo(0, 0);
  };
  const remove = (item: Item) => {
    if (
      !confirm(
        `Xoá “${item.p.name || "dự án chưa có tên"}”? Dự án sẽ biến mất khỏi web sau khi bạn đăng.`,
      )
    )
      return;
    setItems((all) => all.filter((i) => i.id !== item.id));
    leave();
  };

  const publish = async () => {
    if (!doc) return;
    ask.current?.close();
    setSaving(true);
    setError("");
    setSite("");
    setCommit("");
    try {
      const sent = files;
      const res = await api<Doc & { commit: string; base: string | null }>("", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: text({
          ...doc,
          base: info?.base,
          files: sent,
        }),
      });
      setServer({
        projects: res.projects,
        about: res.about,
        gallery: res.gallery,
      });
      setItems((all) => all.map((i, k) => ({ ...i, p: res.projects[k] })));
      setShots(wall(res.gallery));
      setAbout(res.about);
      setOrigin({});
      setResumed(false);
      forget();
      if (res.commit) {
        setSite("wait");
        setCommit(res.commit);
        const fresh = await api<Loaded>();
        setInfo((i) => i && { ...i, base: fresh.base });
      } else {
        setSite("live");
        setFiles({}); // in the project folder now
        setInfo((i) => i && { ...i, base: res.base ?? i.base });
      }
    } catch (e) {
      if ((e as ApiError).status === 409) {
        // Changed from elsewhere meanwhile: what's here is offered back
        const mine = { base: "", ...doc, files };
        const fresh = await api<Loaded>().catch(() => null);
        if (fresh) {
          const { projects, about, gallery, ...rest } = fresh;
          setOld(mine);
          setServer({ projects, about, gallery });
          setInfo(rest);
          show({ projects, about, gallery });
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
  if (phase === "setup")
    return (
      <Shell ref={scroll}>
        <Setup />
      </Shell>
    );
  if (phase === "load" || !info || !about || !site0)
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
            <p className="text-[14px] text-black/60">Đang mở…</p>
          )}
        </Middle>
      </Shell>
    );

  const item = items.find((i) => i.id === open);
  const taken = new Set(
    items.flatMap((i) =>
      i.p.gallery.filter((g) => !("img" in g)).map((g) => text(g)),
    ),
  );
  const free: Block[] = info.blocks.filter((b) => !taken.has(text(b)));
  const verb = info.local ? "Lưu" : "Đăng lên web";
  const gone = server.filter(
    (p) => !items.some((i) => i.p.name === p.name || origin[i.id] === p.name),
  );

  return (
    <Shell ref={scroll}>
      <header className="sticky top-0 z-10 border-b border-black/10 bg-background">
        <div className="mx-auto flex h-16 max-w-[1080px] items-center gap-2 px-3 sm:px-4">
          {item ? (
            <button
              type="button"
              className={bare}
              onClick={leave}
              aria-label="Về danh sách"
            >
              <Icon name="back" />
            </button>
          ) : null}
          <h1 className="min-w-0 truncate text-[17px] font-medium">
            {item ? item.p.name || "Dự án mới" : "Studio"}
          </h1>
          <span className="min-w-0 flex-1 truncate text-right text-[12px] text-black/55 max-sm:hidden">
            {dirty ? "Có thay đổi chưa đăng, đã giữ trên máy này" : ""}
          </span>
          <button
            type="button"
            className={`${primary} max-sm:ml-auto`}
            disabled={!dirty || saving}
            onClick={() =>
              info.local ? void publish() : ask.current?.showModal()
            }
          >
            {saving ? "Đang gửi…" : verb}
          </button>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1080px] flex-col gap-3 px-3 pt-4 pb-24 sm:px-4">
        {info.local && (
          <Notice>
            Bạn đang sửa trên máy làm web: “Lưu” chỉ ghi vào thư mục dự án, web
            thật chưa đổi.
          </Notice>
        )}
        {error && (
          <Notice bad>
            <span className="whitespace-pre-line">{error}</span>
          </Notice>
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
              Web đã được sửa từ nơi khác, sau khi bạn bắt đầu bản nháp trên máy
              này. Dưới đây là bản trên web.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className={quiet}
                onClick={() => {
                  show(old);
                  setFiles(old.files);
                  setOld(null);
                }}
              >
                Dùng bản nháp của tôi, thay bản trên web
              </button>
              <button
                type="button"
                className={quiet}
                onClick={() => {
                  setOld(null);
                  forget();
                }}
              >
                Bỏ bản nháp
              </button>
            </div>
          </Notice>
        )}
        {resumed && dirty && !item && (
          <Notice>
            <div className="flex flex-wrap items-center justify-between gap-3">
              Đã mở lại phần bạn sửa dở lần trước.
              <button
                type="button"
                className={quiet}
                onClick={() => {
                  if (!confirm("Bỏ mọi thay đổi chưa đăng?")) return;
                  show(site0);
                  setFiles({});
                  setResumed(false);
                }}
              >
                Bỏ, lấy bản trên web
              </button>
            </div>
          </Notice>
        )}

        {!item && (
          <nav aria-label="Phần" className="flex gap-1 px-1 pt-2">
            {TABS.map(([t, label]) => (
              <button
                key={t}
                type="button"
                aria-current={tab === t ? "page" : undefined}
                className={`${tab === t ? primary : quiet} relative`}
                onClick={() => {
                  setTab(t);
                  scroll.current?.scrollTo(0, 0);
                }}
              >
                {label}
                {edited[t] && (
                  <>
                    <span
                      aria-hidden
                      className="size-1.5 rounded-full bg-accent"
                    />
                    <span className="sr-only">, vừa sửa</span>
                  </>
                )}
              </button>
            ))}
          </nav>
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
        ) : item ? (
          <Editor
            key={item.id}
            p={item.p}
            was={nameWas(item)}
            files={files}
            blocks={free}
            onChange={(patch, added) => edit(item.id, patch, added)}
            onRemove={() => remove(item)}
          />
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 px-1 pt-2">
              <h2 className="text-[22px] font-medium">{items.length} dự án</h2>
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
            {!info.local && info.locked && (
              <button
                type="button"
                className={`${quiet} mt-3 self-start`}
                onClick={async () => {
                  await api("/login", { method: "DELETE" }).catch(() => {});
                  setPhase("login");
                }}
              >
                Đăng xuất
              </button>
            )}
          </>
        )}
      </main>

      <dialog
        ref={ask}
        aria-label={verb}
        className="m-auto w-[min(440px,calc(100vw-24px))] rounded-2xl bg-white p-5 text-black backdrop:bg-black/50 sm:p-6"
      >
        <h2 className="text-[18px] font-medium">Đăng lên web?</h2>
        <ul className="mt-3 flex list-disc flex-col gap-1 pl-4 text-[14px] leading-[1.5]">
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
        </ul>
        <p className="mt-3 text-[13px] leading-[1.5] text-black/60">
          Mọi người sẽ thấy sau 1–2 phút.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            className={quiet}
            onClick={() => ask.current?.close()}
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
      className={`rounded-2xl px-4 py-3 text-[14px] leading-[1.5] ${bad ? "bg-[#ffe9df]" : good ? "bg-[#dcf5e3] text-[#0f5a2c]" : "bg-black/5"}`}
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
      className="h-dvh overflow-y-auto overscroll-contain bg-background text-black"
    >
      {children}
    </div>
  );
}
