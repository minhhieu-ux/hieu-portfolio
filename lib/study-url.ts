"use client";

import { usePathname } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useSyncExternalStore } from "react";
import { allProjects, metaOf, siteTitle, titleOf } from "@/lib/site";
import { projects, slugOf } from "@/lib/work";

// Every project has an address of its own (/infilogis, app/(site)/[project]),
// to send around. Opened from Work or All projects a case study still comes
// up in place, as one move: only the address (and the tab's title) changes
// with it. So the browser's back button closes it and forward opens it again;
// "Next project" takes the address over, so back always leads to the list.

/** The project an address is about, or -1. (/?p=2, the old form, too.) */
export function studyAt({ pathname, search } = window.location) {
  const i = projects.findIndex((p) => `/${slugOf(p)}` === pathname);
  if (i >= 0 || !search) return i;
  const p = new URLSearchParams(search).get("p");
  return p && projects[Number(p)] ? Number(p) : -1;
}

// The page a case study is open over: Work, or All projects.
let place = "/";
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const known = new Set(projects.map((p) => `/${slugOf(p)}`));
const pageOf = (pathname: string, over: string) =>
  known.has(pathname) ? over : pathname;

/** The page on show, whichever project is open over it. */
export function usePage() {
  const over = useSyncExternalStore(
    subscribe,
    () => place,
    () => "/",
  );
  return pageOf(usePathname(), over);
}
export const pageNow = () => pageOf(window.location.pathname, place);

// Loaded again with a study open: the list behind it in the history is another
// page load's by now, so closing it doesn't go back there (it'd come in anew).
if (typeof window !== "undefined" && window.history.state?.study)
  window.history.replaceState(
    { ...window.history.state, study: undefined },
    "",
  );

/** The address becomes the project's. */
export function studyOpened(i: number) {
  const url = `/${slugOf(projects[i % projects.length])}`;
  const { pathname, search } = window.location;
  if (pathname === url) return;
  // `study`: there's a list right behind it in the history
  // (from an old link, /?p=…; any other query, a share's, is still the list's)
  if (known.has(pathname) || new URLSearchParams(search).has("p"))
    window.history.replaceState(
      { study: window.history.state?.study },
      "",
      url,
    );
  else window.history.pushState({ study: true }, "", url);
}

/** Keeps the address in step with the open case study (`detail`). */
export function useStudyUrl(
  detail: number | null,
  base: string,
  /** The browser's back and forward. */
  go: {
    open: (i: number) => void;
    /** `still`: the browser has already moved the page itself (a swipe). */
    close: (still: boolean) => void;
  },
) {
  useEffect(() => {
    place = base;
    listeners.forEach((l) => l());
  }, [base]);

  // (Once each: coming back to a page left with a study open runs this again
  // with that study, just before it's let go.)
  const told = useRef<number | null>(null);
  useEffect(() => {
    if (told.current === detail) return;
    told.current = detail;
    if (detail !== null) studyOpened(detail);
  }, [detail]);

  // The tab's title. Next puts back the title of the page that was loaded
  // (/infilogis, say, left and come back to), so it's watched, too.
  useEffect(() => {
    const list = (base === allProjects && metaOf("all").title) || siteTitle;
    const want = detail === null ? list : titleOf(projects[detail].name);
    const set = () => {
      if (pageNow() === base && document.title !== want) document.title = want;
    };
    set();
    const watch = new MutationObserver(set);
    watch.observe(document.head, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => watch.disconnect();
  }, [detail, base]);

  const onPop = useEffectEvent((e: PopStateEvent) => {
    const i = studyAt();
    if (i >= 0) {
      if (i !== detail) go.open(i);
    } else if (window.location.pathname === base)
      go.close(e.hasUAVisualTransition); // (or still on its way open)
  });
  useEffect(() => {
    const pop = (e: PopStateEvent) => onPop(e);
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
}

/** Once the visitor has closed a case study: the address is the page's again.
 *  (Not when the page is simply left: it's the next page's by then.) */
export function studyClosed() {
  if (!known.has(window.location.pathname)) return;
  if (window.history.state?.study) window.history.back();
  else window.history.replaceState(null, "", place);
}
