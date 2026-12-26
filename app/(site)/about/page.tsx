import Image from "next/image";
import { Panel } from "@/components/panel";
import { AboutDials, AboutGame } from "@/components/mobile-chrome";
import { Reveal } from "@/components/reveal";
import { email, phone, socials } from "@/lib/site";
import portrait from "@/public/images/about/portrait.webp";

// About — Figma 61:3010. Top left, 72 down and 24 in: the portrait (210×242,
// corners 8, #ccc behind). The headline (Instrument Sans Medium 72, leading 1,
// tracking 2%) starts 264 down, its first line indented 260 so it sits
// beside the portrait's foot. At the bottom, 24 in from the sides and the
// foot: on the left, rows of label (40% black; the column as wide as the
// longest) and, 16 on, its value, 40 apart, 538 wide; on the right (500 wide), the statement (32, leading 1.1)
// on top and Capabilities at the bottom. Every text Medium; labels 12, values 14
// (16 between the lines of a list); headline, statement and labels tracked 2%.
// Narrow panels stack it all (and scroll): the sidebar's clock and disc on
// top, the portrait and headline, the statement, then
// Contact, Social media, Experience, Clients, Capabilities (Figma 97:4131); at the end the sidebar's game; wide ones are locked: no scrolling
// (the lines flipping in at the foot can't push it either). On the way in, the portrait slides up and
// every line flips up into place, top to bottom (components/reveal.tsx).

const TEXT =
  "font-ui text-[max(13px,calc(var(--u)*14))] sm:max-lg:text-[clamp(15px,2vw,20px)] leading-[1.3] font-medium";
const LABEL =
  "font-ui text-[max(11px,calc(var(--u)*12))] sm:max-lg:text-[clamp(13px,1.7vw,17px)] leading-[1.2] max-lg:leading-[1.3] font-medium tracking-[0.02em] max-lg:tracking-normal grid shrink-0 text-black/40";
// Labels on the left: on desktop their values start under the "H" of "Hey"
// (LEAD in, and its side bearing); a label too long for that breaks before
// its "&". Below lg label and value share the width 162 : 212, 8 apart.
const LONGEST = "&\u00a0collaborations";
const LEAD = "lg:w-[calc(var(--u)*264-max(16px,var(--u)*16))]";
const TRIM = "[text-box:trim-both_cap_alphabetic]";

// The line breaks are the design's (Figma): on wide panels each line is a
// block of its own, never wrapping; narrow ones let the text run on. Each
// line flips in on its own (on narrow ones the text runs on, so the lines
// just fade in). Only the first takes the headline's indent.
function Lines({ lines }: { lines: React.ReactNode[] }) {
  return lines.map((line, k) => (
    <span key={k}>
      {k > 0 && " "}
      <span
        data-flip
        className={`inline lg:block lg:whitespace-nowrap ${k > 0 ? "indent-0" : ""}`}
      >
        {line}
      </span>
    </span>
  ));
}

const experience = [
  ["Bearplus", "2025-26", "https://bear.plus/"],
  ["Lifesup", "2023-25", "https://lifesup.com.vn/"],
  ["WWIN", "2023", "https://wwin.vn/"],
  ["Afada", "2022", "https://afada.vn/"],
];
const capabilities = [
  "UI/UX Design",
  "Website Design",
  "Application Design",
  "Design System",
  "Brand identity",
  "Shopify Design",
  "Framer",
  "Development",
];

function Row({
  label,
  children,
  className = "",
  lead = LEAD,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** Its label's width on desktop. */
  lead?: string;
}) {
  return (
    <div
      className={`flex items-start gap-[max(16px,calc(var(--u)*16))] max-lg:grid max-lg:grid-cols-[minmax(0,162fr)_minmax(0,212fr)] max-lg:gap-2 ${className}`}
    >
      <p data-flip className={`m-0 ${LABEL} ${lead}`}>
        <span className={`[grid-area:1/1] ${TRIM}`}>{label}</span>
      </p>
      <div className={`min-w-0 flex-1 ${TEXT} text-black`}>{children}</div>
    </div>
  );
}

// The link look: on hover (or keyboard focus) an underline draws in from
// the left; below lg the hit area is padded out for a finger (LINKS takes
// the first and last one's padding back, so the text lines up with its label).
const UNDERLINE = `w-fit relative max-lg:py-2 max-lg:after:bottom-1 after:absolute after:inset-x-0 after:-bottom-[0.25em] after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-500 after:ease-[cubic-bezier(0.22,1,0.36,1)] after:content-[""] hover:after:scale-x-100 focus-visible:outline-none focus-visible:after:scale-x-100`;

const LINKS = "max-lg:-my-2";

// A value line: a link when it has somewhere to go; on hover its
// underline draws in from the left.
function Item({ href, children }: { href?: string; children: string }) {
  const line = `m-0 block ${TRIM}`;
  if (!href)
    return (
      <p data-flip className={line}>
        {children}
      </p>
    );
  const away = href.startsWith("http");
  return (
    <a
      data-flip
      href={href}
      {...(away ? { target: "_blank", rel: "noreferrer" } : {})}
      className={`${line} ${UNDERLINE}`}
    >
      {children}
    </a>
  );
}

export default function AboutPage() {
  return (
    <Panel
      label="About"
      className="max-lg:-inset-x-2 max-lg:-inset-y-1.5 max-lg:snap-y max-lg:snap-mandatory max-lg:px-2 max-lg:py-1.5 max-lg:[scroll-padding:6px] max-lg:[scrollbar-width:none] lg:overflow-y-hidden! lg:overscroll-none"
    >
      {/* Phones and tablets: two cards, the dials and the words, scrolling
          together; at the end, the next swipe goes on to the game's card */}
      <div className="max-lg:snap-start lg:contents">
        <AboutDials />
        <Reveal className="max-lg:neu max-lg:mt-1.5 max-lg:overflow-clip relative flex lg:min-h-full flex-col gap-[calc(var(--u)*96)] px-[max(16px,calc(var(--u)*24))] max-lg:px-4 pt-[max(56px,calc(var(--u)*72))] max-lg:gap-[clamp(30px,4.5vw,44px)] max-lg:pt-4 pb-[max(16px,calc(var(--u)*24))] max-lg:pb-5">
          <div className="relative lg:min-h-[calc(var(--u)*400)]">
            <div
              data-rise
              className="sheen-loop relative h-[calc(var(--u)*242)] w-[calc(var(--u)*210)] overflow-clip rounded-shot [corner-shape:squircle] max-lg:aspect-[210/242] max-lg:h-auto max-lg:w-[35%]"
            >
              {/* The frame (corners 8) stays put; this slides up inside it */}
              <div className="absolute inset-0 bg-[#ccc]">
                <Image
                  src={portrait}
                  alt="Portrait of Ngo Minh Hieu"
                  fill
                  preload
                  sizes="(min-width: 1024px) and (orientation: landscape) 12vw, 35vw"
                  className="object-cover"
                />
              </div>
            </div>
            {/* Its first line beside the portrait's foot (264 down: 192
              below the portrait's top). Below lg the same, in the flow:
              pulled up by the height of its capitals, so the first line
              stands on the portrait's foot, 16 (tablets 24) to its right;
              small phones: small enough for "Hey, I'm Hiếu!" to fit there */}
            <h1 className="m-0 font-ui text-[max(34px,calc(var(--u)*72))] max-lg:text-[min(9.4vw-7px,clamp(32px,6.5vw,68px))] max-lg:leading-[1.05] max-lg:text-pretty leading-none font-medium tracking-[0.02em] text-black [text-box:trim-both_cap_alphabetic] max-lg:-mt-[0.7em] max-lg:indent-[calc(35%+16px)] sm:max-lg:indent-[calc(35%+24px)] lg:absolute lg:inset-x-0 lg:top-[calc(var(--u)*192)] lg:indent-[calc(var(--u)*260)]">
              <Lines
                lines={[
                  "Hey, I'm\u00a0Hiếu! I\u00a0design fun apps,",
                  "websites and brands, and I\u00a0have loved",
                  "doing it for\u00a04+\u00a0years",
                ]}
              />
            </h1>
          </div>

          <div className="mt-auto flex flex-col gap-10 max-lg:mt-0 max-lg:gap-[clamp(40px,5vw,52px)] lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-col gap-[calc(var(--u)*40)] max-lg:contents lg:w-[calc(var(--u)*538)]">
              <Row
                label={
                  <>
                    Clients <br className="lg:hidden" />
                    {LONGEST}
                  </>
                }
                className="max-lg:order-5"
              >
                {/* (text-pretty: with the plain wrap Chrome sets the
                  trimmed first line 3px off from the rest) */}
                <p className={`m-0 max-lg:text-pretty ${TRIM}`}>
                  <Lines
                    lines={[
                      "Tesla Education, Viettel, FPT,",
                      "Ministry of National Defense of Vietnam,",
                      "CORE, Vietson Group, Infilogis, PowerShop",
                      <span key="more">
                        Thailand, Virical, Educhain{" "}
                        <span className="text-black/40">and more</span>
                      </span>,
                    ]}
                  />
                </p>
              </Row>
              <Row label="Experience" className="max-lg:order-4">
                <ul
                  className={`m-0 flex list-none flex-col gap-[calc(var(--u)*16)] p-0 max-lg:gap-0 ${LINKS}`}
                >
                  {experience.map(([place, years, href]) => (
                    <li
                      data-flip
                      key={place}
                      className="flex items-center justify-between gap-4"
                    >
                      <a
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        className={`block ${TRIM} ${UNDERLINE}`}
                      >
                        {place}
                      </a>
                      <span className={`text-black/40 max-lg:font-normal ${TRIM}`}>{years}</span>
                    </li>
                  ))}
                </ul>
              </Row>
              <Row label="Social media" className="max-lg:order-3">
                <div className={`flex flex-col gap-[calc(var(--u)*16)] max-lg:gap-0 ${LINKS}`}>
                  {socials.map((s) => (
                    <Item key={s.name} href={s.href}>
                      {s.name}
                    </Item>
                  ))}
                </div>
              </Row>
              <Row label="Contact" className="max-lg:order-2">
                <div className={`flex flex-col gap-[calc(var(--u)*16)] max-lg:gap-0 ${LINKS}`}>
                  <Item href={`mailto:${email}`}>{email}</Item>
                  <Item href={`tel:${phone.replace(/\s/g, "")}`}>{phone}</Item>
                </div>
              </Row>
            </div>

            <div className="flex flex-col justify-between gap-12 self-stretch max-lg:contents lg:w-[calc(var(--u)*500)]">
              <p className="m-0 max-lg:order-1 max-lg:mb-[19px] font-ui text-[max(22px,calc(var(--u)*32))] max-lg:text-[clamp(22px,4vw,40px)] max-lg:text-balance leading-[1.1] max-lg:leading-[1.3] font-medium tracking-[0.02em] max-lg:tracking-normal text-black [text-box:trim-both_cap_alphabetic]">
                <Lines
                  lines={[
                    "I\u00a0start by listening, sketch",
                    "fast, and keep things simple",
                    "until they feel just right",
                  ]}
                />
              </p>
              {/* On desktop its label stands on top, 16 above the list */}
              <Row
                label="Capabilities"
                className="max-lg:order-6 lg:flex-col"
                lead=""
              >
                <ul className={`m-0 list-none p-0 ${TRIM}`}>
                  {capabilities.map((c) => (
                    <li data-flip key={c}>
                      {c}
                    </li>
                  ))}
                </ul>
              </Row>
            </div>
          </div>
        </Reveal>
      </div>
      <AboutGame />
    </Panel>
  );
}
