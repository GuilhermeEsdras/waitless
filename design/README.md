<a id="top"></a>

<p align="center">
  <a href="../README.md">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="../docs/brand/assets/mark-dark.svg">
      <img src="../docs/brand/assets/mark.svg" alt="Waitless" width="40">
    </picture>
  </a>
</p>

<h1 align="center">design</h1>

<p align="center">
  <strong>One JSON source of truth that paints the Next.js app, Tailwind theme, PWA chrome, and Brand Book in lockstep.</strong>
</p>

<p align="center">
  <img alt="Design Tokens" src="https://img.shields.io/badge/Design_Tokens-JSON-2f4ae0?style=flat-square&logo=json&logoColor=white">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white">
  <img alt="CSS3 Variables" src="https://img.shields.io/badge/CSS_Custom_Props-1572B6?style=flat-square&logo=css3&logoColor=white">
  <img alt="Node.js" src="https://img.shields.io/badge/Generator-tokens.mjs-339933?style=flat-square&logo=nodedotjs&logoColor=white">
</p>

<p align="center">
  📍 <a href="../README.md">Waitless</a> / <strong>design</strong> · Step 4 of 8<br>
  <a href="../apps/api/README.md">api</a> · <a href="../apps/web/README.md">web</a> · <a href="../contracts/README.md">contracts</a> · <strong>design</strong> · <a href="../build-logic/README.md">build-logic</a> · <a href="../infra/README.md">infra</a> · <a href="../scripts/README.md">scripts</a> · <a href="../docs/README.md">docs</a>
</p>

---

## Table of Contents

- [Why this folder exists](#why-this-folder-exists)
- [Brand palette swatches](#brand-palette-swatches)
- [How tokens reach the browser](#how-tokens-reach-the-browser)
- [Code highlights from tokens and compiler](#code-highlights-from-tokens-and-compiler)
- [Token groups](#token-groups)
- [Editing and brand rules](#editing-and-brand-rules)

## Why this folder exists

Hardcoded hex colors scattered across React components inevitably turn into three slightly different
blues, broken dark-mode contrast, and stale brand documentation. [`tokens.json`](tokens.json) gives
Waitless a calm, unmistakable visual voice: crisp Snow/Ink surfaces, one decisive Cobalt accent for
"your turn" and primary actions, tabular Big Shoulders Display numbers built for TV boards across a
room, and a strict 4 px spacing grid.

## Brand palette swatches

<p>
  <img alt="Ink #0e1525" src="https://img.shields.io/badge/Ink-%230e1525-0e1525?style=for-the-badge">
  <img alt="Graphite #4a5468" src="https://img.shields.io/badge/Graphite-%234a5468-4a5468?style=for-the-badge">
  <img alt="Fog #e6e9ef" src="https://img.shields.io/badge/Fog-%23e6e9ef-e6e9ef?style=for-the-badge">
  <img alt="Snow #f8f9fb" src="https://img.shields.io/badge/Snow-%23f8f9fb-f8f9fb?style=for-the-badge">
  <img alt="Cobalt #2f4ae0" src="https://img.shields.io/badge/Cobalt-%232f4ae0-2f4ae0?style=for-the-badge">
  <img alt="Cobalt Lift #7b8fff" src="https://img.shields.io/badge/Cobalt_Lift-%237b8fff-7b8fff?style=for-the-badge">
  <img alt="Danger #c8323c" src="https://img.shields.io/badge/Danger-%23c8323c-c8323c?style=for-the-badge">
</p>

## How tokens reach the browser

```mermaid
flowchart LR
  JSON["design/tokens.json<br/>(Single Source of Truth)"] --> Script["apps/web/scripts/tokens.mjs"]
  Script --> CSS["apps/web/app/tokens.css<br/>(@theme + light/dark :root)"]
  CSS --> Web["Tailwind CSS 4<br/>globals.css & motion.css"]
  JSON --> Brand["docs/brand/index.html<br/>Interactive Brand Book"]
```

## Code highlights from tokens and compiler

Inside [`tokens.json`](tokens.json), semantic tokens map directly onto light/dark themes and motion
timings:

```json
"ticketState": {
  "waiting":   { "bg": "{semantic.surface}", "fg": "{semantic.fg}" },
  "called":    { "bg": "{color.cobalt}", "fg": "{color.white}" },
  "served":    { "bg": "{semantic.hairline}", "fg": "{semantic.fgMuted}" },
  "noShow":    { "bg": "{semantic.hairline}", "fg": "{color.danger}" },
  "cancelled": { "bg": "{semantic.hairline}", "fg": "{semantic.fgMuted}" }
},
"motion": {
  "easeOut":   "cubic-bezier(0.23, 1, 0.32, 1)",
  "easeSpring": "cubic-bezier(0.32, 0.72, 0, 1)",
  "fast": "160ms", "base": "280ms", "slow": "560ms"
}
```

Before every `pnpm dev` and `pnpm build`, [`tokens.mjs`](../apps/web/scripts/tokens.mjs) compiles
those references into `apps/web/app/tokens.css`, which is imported by
[`globals.css`](../apps/web/app/globals.css) alongside [`motion.css`](../apps/web/app/motion.css).

## Token groups

| Group | What it controls | Highlight values |
|---|---|---|
| `color` & `semantic` | Base palette and light/dark CSS surface roles | Cobalt `#2f4ae0` (6.6:1 contrast with white) |
| `ticketState` | Visual identity of every ticket lifecycle state | Waiting, Called (full Cobalt), Served, No-Show, Cancelled |
| `font` & `type` | Self-hosted typography and fluid `clamp()` sizing | `Big Shoulders Display`, `Instrument Sans`, `Geist Mono` |
| `space`, `radius`, `shadow` | Layout rhythm and depth | 4 px grid, ticket corner `18px`, soft lift shadows |
| `motion` | Shared curves and reduced-motion accessibility | Only `transform` and `opacity` animate; color change stays on |
| `breakpoint` | Responsive targets from phone to lobby TV | `390px` (sm) up to `1920px` (tv) |

## Editing and brand rules

<details>
<summary>🎨 Workflow and links for brand governance</summary>

1. Edit [`tokens.json`](tokens.json), never the generated `apps/web/app/tokens.css`.
2. Run `pnpm --dir apps/web generate` (or `pnpm dev` / `pnpm build`) to regenerate CSS tokens.
3. See the tokens at work in the [live design system](https://lab.esdras.tech/waitless/design-system/index.html): palette, roles, type, space, radius and motion all read this file.
4. Read [`BRAND.md`](../docs/brand/BRAND.md) for logo usage, tone of voice (zero em dashes/en dashes), and accessibility contrast rules, or open [`docs/brand/index.html`](../docs/brand/index.html) for the interactive brand book.

</details>

---

<table width="100%">
  <tr>
    <td align="left" width="33%"><a href="../contracts/README.md">← Previous: contracts</a></td>
    <td align="center" width="34%"><a href="../README.md">⌂ Repository Home</a> · <a href="#top">↑ Back to top</a></td>
    <td align="right" width="33%"><a href="../build-logic/README.md">Next: build-logic →</a></td>
  </tr>
</table>
