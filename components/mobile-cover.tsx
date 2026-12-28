"use client";

import Image from "next/image";
import { useState } from "react";
import type { Img } from "@/lib/work";

// Phones and tablets: a project's own cover for them (`cover.mobile`, 4:3),
// at the top of its case study. The study opens on the card's picture, which
// has come up from the list; this one fades in over it once it's there.
// (Lazy: a desktop, where it's hidden, never loads it.)
export function MobileCover({ img }: { img: Img }) {
  const [ready, setReady] = useState(false);
  return (
    <Image
      data-mobile-cover
      src={img}
      alt=""
      fill
      loading="lazy"
      decoding="async"
      sizes="100vw"
      onLoad={() => setReady(true)}
      className={`object-cover transition-opacity duration-500 lg:hidden ${ready ? "" : "opacity-0"}`}
    />
  );
}
