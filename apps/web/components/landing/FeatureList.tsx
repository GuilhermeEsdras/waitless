"use client";

import { type ReactNode, useState } from "react";

export type Feature = { key: string; title: string; body: string; preview: ReactNode };

/**
 * What a business gets, one row each. On wide screens the picture of the active row fills the panel
 * beside the list; on phones every row carries its own. The words are always all there.
 */
export function FeatureList({ features }: { features: Feature[] }) {
  const [active, setActive] = useState(0);
  return (
    <ul className="features reveal mt-12">
      {features.map((feature, i) => (
        <li key={feature.key} className="feature" data-active={i === active}>
          <div className="feature-text">
            <h3 className="text-xl font-semibold tracking-[-0.02em]">
              <button
                type="button"
                className="feature-button"
                aria-pressed={i === active}
                onClick={() => setActive(i)}
                onFocus={() => setActive(i)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
              >
                {feature.title}
              </button>
            </h3>
            <p className="mt-1.5 text-fg-muted">{feature.body}</p>
          </div>
          <div className="feature-preview" aria-hidden>
            {feature.preview}
          </div>
        </li>
      ))}
    </ul>
  );
}
