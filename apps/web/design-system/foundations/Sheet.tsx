import { type ReactNode, useId } from "react";

/** The frame of every foundation page: what it is in one line, then the specimens. */
export function Sheet({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  return (
    <main className="ds-sheet">
      <header className="ds-sheet-head stagger">
        <h1>{title}</h1>
        <p className="ds-lead">{lead}</p>
      </header>
      {children}
    </main>
  );
}

export function Section({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className="ds-sheet-section" aria-labelledby={id}>
      <div>
        <h2 id={id}>{title}</h2>
        {lead && <p>{lead}</p>}
      </div>
      {children}
    </section>
  );
}
