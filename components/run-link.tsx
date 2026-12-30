import { sites } from "@/lib/work";

// A link out, in running text: underlined at rest; on hover (or keyboard
// focus) the line slides off to the right and draws in again from the left,
// as "All projects" does on Work (`underline-run`, globals.css).
export function RunLink({
  href,
  plain = false,
  children,
}: {
  href: string;
  /** No line at rest: it draws in from the left on hover. */
  plain?: boolean;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`bg-[linear-gradient(currentColor,currentColor)] bg-no-repeat focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        plain
          ? "bg-[length:0_1px] bg-[position:100%_100%] transition-[background-size] duration-400 ease-out hover:bg-[length:100%_1px] hover:bg-[position:0_100%] focus-visible:bg-[length:100%_1px] focus-visible:bg-[position:0_100%]"
          : "bg-[length:100%_1px] bg-[position:0_100%] hover:animate-[underline-run_0.7s_ease-in-out] focus-visible:animate-[underline-run_0.7s_ease-in-out]"
      }`}
    >
      {children}
    </a>
  );
}

const names = new RegExp(`(${Object.keys(sites).join("|")})`);

/** The text, with every name that has a website (`sites` in lib/work.ts)
 *  linked to it. */
export const linked = (text: string, plain = false) =>
  text.split(names).map((part, i) =>
    sites[part] ? (
      <RunLink key={i} href={sites[part]} plain={plain}>
        {part}
      </RunLink>
    ) : (
      part
    ),
  );
