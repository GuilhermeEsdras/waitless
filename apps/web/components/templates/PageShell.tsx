import type { ReactNode } from "react";
import { Header } from "@/components/organisms/site/Header";

/** The only three column widths: a phone, a page to read, and a place to work. */
export type PageWidth = "phone" | "reading" | "wide";

const WIDTH: Record<PageWidth, string> = { phone: "max-w-md", reading: "max-w-3xl", wide: "max-w-5xl" };

/** The header and one centered column. Every page that is not the landing or a TV is built on it. */
export function PageShell({
  width = "wide",
  customer,
  right,
  glow,
  className = "",
  children,
}: {
  width?: PageWidth;
  /** Someone in a line: no account, no menu, only theme and language. */
  customer?: boolean;
  /** Extra controls at the end of the header. */
  right?: ReactNode;
  /** The soft light behind the title of a page that welcomes someone. */
  glow?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <>
      <Header account={!customer} menu={!customer} right={right} />
      <main className={`relative isolate mx-auto w-full ${WIDTH[width]} px-5 pb-24 ${className}`}>
        {glow && <div className="page-glow" aria-hidden />}
        {children}
      </main>
    </>
  );
}
