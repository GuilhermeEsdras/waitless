import tokens from "../../../../design/tokens.json";

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** The palette and the roles that change with the theme. */
export function Colors() {
  return (
    <div className="grid gap-10 text-fg">
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {Object.entries(tokens.color).map(([name, { value, use }]) => (
          <li key={name}>
            <div
              className="h-20 rounded-md shadow-[inset_0_0_0_1px_var(--hairline)]"
              style={{ background: `var(--color-${kebab(name)})` }}
            />
            <p className="mt-2 font-semibold">{name}</p>
            <p className="font-mono text-xs text-fg-muted">{value}</p>
            <p className="mt-1 text-sm text-fg-muted">{use}</p>
          </li>
        ))}
      </ul>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {["bg", "surface", "fg", "fgMuted", "hairline", "accent", "onAccent"].map((name) => (
          <li key={name}>
            <div
              className="h-12 rounded-md shadow-[inset_0_0_0_1px_var(--hairline)]"
              style={{ background: `var(--${kebab(name)})` }}
            />
            <p className="mt-2 font-mono text-xs text-fg-muted">--{kebab(name)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

const SAMPLES = { ticket: "A042", board: "A042", code: "DEMO42" } as Record<string, string>;

export function Typography() {
  return (
    <ul className="grid gap-8 text-fg">
      {Object.entries(tokens.type).map(([name, style]) => (
        <li key={name} className="grid gap-2 overflow-hidden border-b border-hairline pb-6">
          <p className="font-mono text-xs text-fg-muted">
            {name} · {style.font} · {style.size}
          </p>
          <p
            style={{
              // The two giant sizes are capped so the list stays readable.
              fontSize: name in SAMPLES && name !== "code" ? "6rem" : style.size,
              lineHeight: style.leading,
              letterSpacing: "tracking" in style ? style.tracking : undefined,
              fontFamily: `var(--font-${style.font})`,
              fontWeight: "weight" in style ? style.weight : style.font === "display" ? 800 : undefined,
            }}
          >
            {SAMPLES[name] ?? "Leave the line. Keep your place."}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function Shape() {
  return (
    <div className="grid gap-10 text-fg">
      <ul className="flex flex-wrap gap-6">
        {Object.entries(tokens.radius).map(([name, value]) => (
          <li key={name}>
            <div
              className="size-24 bg-surface shadow-[inset_0_0_0_1px_var(--hairline)]"
              style={{ borderRadius: value }}
            />
            <p className="mt-2 font-mono text-xs text-fg-muted">
              {name} · {value}
            </p>
          </li>
        ))}
      </ul>
      <ul className="flex flex-wrap gap-10">
        {Object.entries(tokens.shadow).map(([name, value]) => (
          <li key={name}>
            <div className="h-24 w-40 rounded-lg bg-surface" style={{ boxShadow: value }} />
            <p className="mt-4 font-mono text-xs text-fg-muted">shadow-{name}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Hover or focus a row to play its curve. */
export function Motion() {
  const { easeOut, easeSpring, easeInOut } = tokens.motion;
  return (
    <ul className="grid gap-3 text-fg">
      {Object.entries({ easeOut, easeSpring, easeInOut }).map(([name, curve]) => (
        <li key={name}>
          <button type="button" className="group w-full rounded-md bg-surface p-4 text-left">
            <span className="font-mono text-xs text-fg-muted">
              {name} · {curve}
            </span>
            <span className="mt-3 block pr-5">
              <span
                className="block w-full transition-transform duration-[560ms] group-hover:translate-x-full group-focus-visible:translate-x-full"
                style={{ transitionTimingFunction: curve }}
              >
                <span className="block size-5 rounded-full bg-accent" />
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
