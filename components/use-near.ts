"use client";

import { useEffect, useState, type RefObject } from "react";

/** For the interactive cards of a case study. near: within a screen of the
 *  panel, time to load; seen: on screen, time to move. */
export function useNear(ref: RefObject<HTMLElement | null>) {
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const loads = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setNear(true);
        loads.disconnect();
      },
      { root: el.closest("[role=dialog]"), rootMargin: "100% 0px" },
    );
    const shows = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), {
      threshold: 0.25,
    });
    loads.observe(el);
    shows.observe(el);
    return () => {
      loads.disconnect();
      shows.disconnect();
    };
  }, [ref]);
  return { near, seen };
}
