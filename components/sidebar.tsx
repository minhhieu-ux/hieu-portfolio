"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { useLeave } from "@/lib/leave";
import { peeking } from "@/lib/peek";
import { useDesktop } from "@/lib/use-desktop";
import { email, isActive, navItems } from "@/lib/site";
import { workOpen } from "@/lib/work-open";
import { usePage } from "@/lib/study-url";
import { FlipText } from "@/components/flip-text";
import { HomeGame } from "@/components/games/home-game";
import { Clock } from "@/components/widgets/clock";
import { MusicDisc } from "@/components/widgets/music-disc";
import logo from "@/public/images/logo.svg";
import arrowUpRight from "@/public/images/arrow-up-right.svg";
import dot from "@/public/images/dot-active.svg";

// Left column shared by every page (Figma section 14:1279), 467 wide since Figma 62:3194:
// intro card 630 · email 71 · menu 71 · widgets 256, 12 apart.
// It stays mounted across navigations; only the active state changes.
export function Sidebar() {
  const pathname = usePage();
  const navRef = useRef<HTMLElement>(null);
  // The logo always lands on a fresh Work (the site opens there): a new
  // count ends the game, and the panel goes back to its top.
  const [fresh, setFresh] = useState(0);
  const leave = useLeave(); // between pages: the panel's way out first
  const desktop = useDesktop();
  const toStart = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (pathname !== "/") leave(e, "/");
    setFresh((n) => n + 1);
    workOpen.close(); // a case study open: back to the reel
    window.scrollTo({ top: 0, behavior: "instant" });
    for (const panel of document.querySelectorAll<HTMLElement>(
      "[data-site-panel] section",
    ))
      panel.scrollTop = 0;
  };

  // The active dot pops in on the newly selected item.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        // A page outside the menu has no active item, so maybe no dot.
        const dots = gsap.utils.toArray("[data-dot]", navRef.current);
        if (dots.length) {
          gsap.from(dots, { scale: 0, duration: 0.5, ease: "back.out(3)" });
        }
      });
      return () => mm.revert();
    },
    { scope: navRef, dependencies: [pathname], revertOnUpdate: true },
  );

  // Desktop only (phones and tablets: components/mobile-chrome.tsx).
  if (!desktop) return null;
  return (
    <div className="hidden min-h-0 flex-col gap-3 lg:flex">
      {/* Intro card — logo, then the same on every page (also with a Work
          case study open): the mascot + "Start game" → the page's own
          game (Work blocks, About brick breaker, Gallery snake). A new page
          starts it afresh. */}
      <section
        data-card
        className="neu relative min-h-[60svh] flex-1 lg:min-h-0"
      >
        <Link
          href="/"
          aria-label="Hiếu — work"
          onClick={toStart}
          className="absolute top-4 left-1/2 z-10 -translate-x-1/2"
        >
          <Image
            src={logo}
            alt=""
            width={61}
            height={24}
            preload
            className="h-6 w-15.25"
          />
        </Link>
        <div className="absolute inset-0 overflow-clip rounded-[inherit] [corner-shape:inherit]">
          <HomeGame page={`${pathname}-${fresh}`} />
        </div>
      </section>

      {/* Email — same on every page (Home 19:1342): Instrument Sans
          Medium 14, black, the arrow after the address */}
      <a
        href={`mailto:${email}`}
        data-card
        className="neu sheen group flex h-17.5 shrink-0 items-center justify-center px-6 font-ui text-email font-medium text-black transition-shadow duration-300 active:shadow-neu-pressed"
      >
        <FlipText>{email}</FlipText>
        <span className="grid size-5 place-items-center">
          <Image
            src={arrowUpRight}
            alt=""
            width={11}
            height={11}
            className="size-2.75 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </span>
      </a>

      {/* Menu */}
      <nav ref={navRef} aria-label="Main" className="flex shrink-0 gap-2">
        {navItems.map(({ href, label }) => {
          // Work stays lit on its own pages (all projects).
          const active = isActive(href, pathname);
          return (
            <Link
              key={href}
              href={href}
              data-card
              {...peeking(href)}
              aria-current={active ? "page" : undefined}
              // Already on the page: Work closes an open case study (the
              // cover goes back into the reel).
              // Another page: its way out first (lib/leave.ts).
              onClick={(e) =>
                pathname === href ? workOpen.close() : leave(e, href)
              }
              className="neu sheen group flex h-17.5 flex-1 items-center justify-center font-pixel text-pixel font-medium tracking-[0.02em] text-black uppercase transition-shadow duration-300 active:shadow-neu-pressed"
            >
              {/* Sixrow Medium 16 (Work 36:1789). The label stays centred;
                  the active dot hangs 6 to its left. */}
              <span className="relative">
                {active && (
                  <Image
                    data-dot
                    src={dot}
                    alt=""
                    width={6}
                    height={6}
                    className="absolute top-1/2 right-full mr-1.5 size-1.5 -translate-y-1/2"
                  />
                )}
                <FlipText>{label}</FlipText>
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Widgets (Home 19:1352) — live clock + "now playing" dot; two
          200×200 dials in the 467×256 card (Figma 62:3256), centred: the same
          room left, right and between them */}
      <section data-card className="neu relative aspect-[467/256] shrink-0">
        <Clock className="absolute top-[10.94%] left-[4.78%] aspect-square w-[42.83%]" />
        <MusicDisc className="absolute top-[10.94%] left-[52.39%] aspect-square w-[42.83%]" />
      </section>
    </div>
  );
}
