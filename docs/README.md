<a id="top"></a>

<p align="center">
  <a href="../README.md">
    <img src="brand/assets/og.en.png" alt="Waitless banner" width="100%">
  </a>
</p>

<h1 align="center">docs</h1>

<p align="center">
  <strong>The architectural memory of Waitless: why every trade-off was made, how the brand speaks, and where the roadmap goes next.</strong>
</p>

<p align="center">
  <img alt="Markdown Docs" src="https://img.shields.io/badge/Documentation-Markdown-0e1525?style=flat-square&logo=markdown&logoColor=white">
  <img alt="Mermaid Diagrams" src="https://img.shields.io/badge/Diagrams-Mermaid-FF3670?style=flat-square&logo=mermaid&logoColor=white">
  <img alt="Bilingual Guides" src="https://img.shields.io/badge/Guides-EN_%2B_PT--BR-2f4ae0?style=flat-square">
  <img alt="MIT License" src="https://img.shields.io/badge/License-MIT-2f4ae0?style=flat-square">
</p>

<p align="center">
  📍 <a href="../README.md">Waitless</a> / <strong>docs</strong> · Step 8 of 8<br>
  <a href="../apps/api/README.md">api</a> · <a href="../apps/web/README.md">web</a> · <a href="../contracts/README.md">contracts</a> · <a href="../design/README.md">design</a> · <a href="../build-logic/README.md">build-logic</a> · <a href="../infra/README.md">infra</a> · <a href="../scripts/README.md">scripts</a> · <strong>docs</strong>
</p>

---

## Table of Contents

- [Why this folder exists](#why-this-folder-exists)
- [Recommended reading path](#recommended-reading-path)
- [Engineering, product, and setup catalog](#engineering-product-and-setup-catalog)
- [Brand and visual system](#brand-and-visual-system)
- [How decisions are recorded](#how-decisions-are-recorded)
- [Full docs directory tree](#full-docs-directory-tree)

## Why this folder exists

Code shows *what* a system does today; `docs` preserves *why* it works that way and *when* it is safe
to change it. Whenever a future contributor wonders why Waitless runs Web Push before SMS, why it
uses SSE instead of WebSockets, why there is a 5-topic Kafka ceiling, or how to test four physical
devices on home Wi-Fi, the answer lives here.

## Recommended reading path

```mermaid
flowchart LR
  P["en/PRODUCT.md<br/>Problem & Scope"] --> A["en/ARCHITECTURE.md<br/>Modules, Concurrency, Kafka"]
  A --> E["en/ENGINEERING-PRINCIPLES.md<br/>SSOT & Hexagonal Rules"]
  E --> D["en/DECISIONS.md<br/>ADRs & Revisit Triggers"]
  D --> L["LOCAL-DEV.md<br/>Run & Test on Devices"]

  A -.-> X["en/EXPERIENCE.md<br/>Motion & PWA Budget"]
  P -.-> B["brand/BRAND.md<br/>Voice & Identity"]
  D -.-> R["ROADMAP.md<br/>Phases 0 to 7"]
```

## Engineering, product, and setup catalog

| Document | Audience | What is inside | Link |
|---|---|---|---|
| **Product** | Everyone | Who Waitless serves, core user stories, explicit non-goals | [`en/PRODUCT.md`](en/PRODUCT.md) |
| **Architecture** | Backend / Systems | Modular monolith, `SKIP LOCKED`, outbox, Kafka, SSE, auth, security | [`en/ARCHITECTURE.md`](en/ARCHITECTURE.md) |
| **Engineering Principles** | Contributors | SSOT contracts, hexagonal dependencies, Testcontainers policy | [`en/ENGINEERING-PRINCIPLES.md`](en/ENGINEERING-PRINCIPLES.md) |
| **Decisions (ADRs)** | Tech leads | Every key architectural choice with "why" and "revisit when" | [`en/DECISIONS.md`](en/DECISIONS.md) |
| **Experience & Motion** | Frontend / UX | Motion curves, reduced-motion discipline, performance budget, PWA | [`en/EXPERIENCE.md`](en/EXPERIENCE.md) |
| **Roadmap** | Project planning | Phases 0 through 7 and future triggers | [`ROADMAP.md`](ROADMAP.md) |
| **Local Setup (EN)** | Developers | Step-by-step boot, env setup, testing multiple phones on Wi-Fi | [`en/LOCAL-DEV.md`](en/LOCAL-DEV.md) |
| **Local Setup (PT-BR)** | Desenvolvedores | Guia completo passo a passo em Português do Brasil | [`pt-BR/LOCAL-DEV.md`](pt-BR/LOCAL-DEV.md) |

## Brand and visual system

| Asset / Doc | What it provides | Link |
|---|---|---|
| **Brand Guidelines** | Name origin, tone of voice, color rules, logo clear space | [`brand/BRAND.md`](brand/BRAND.md) |
| **Interactive Brand Book** | Live HTML showcase of typography, color contrast, marks, and states | [`brand/index.html`](brand/index.html) |
| **Vector & PNG Assets** | SVG icon, light/dark wordmarks, favicon, maskable icons, OG cards | [`brand/assets/`](brand/assets) |
| **App Screenshots** | Synchronized `en` and `pt-BR` mobile/desktop/TV captures | [`screenshots/`](screenshots) |

## How decisions are recorded

Every entry in [`en/DECISIONS.md`](en/DECISIONS.md) follows a lightweight ADR format so future changes
have objective triggers instead of guesswork:

```markdown
## 5. SSE for real time

**Decision:** devices receive updates over Server-Sent Events; commands go over REST.
**Why:** one-way updates, automatic reconnect with `Last-Event-ID`, plain HTTP.
**Revisit when:** a feature needs the client to stream to the server (none planned).
```

> [!TIP]
> Notice the live engineering docs route at [`apps/web/app/docs/page.tsx`](../apps/web/app/docs/page.tsx)
> also links visitors directly into this documentation set from the deployed app.

## Full docs directory tree

<details>
<summary>📚 Browse every file inside docs/</summary>

```text
docs
├── ROADMAP.md                     Phases 0 to 7 and future triggers
├── en/
│   ├── PRODUCT.md                 Problem, audience, scope boundaries
│   ├── ARCHITECTURE.md            Full system design, data model, Kafka, SSE, auth
│   ├── DECISIONS.md               Numbered architectural decision records
│   ├── ENGINEERING-PRINCIPLES.md  SSOT, hexagonal boundaries, Testcontainers
│   ├── EXPERIENCE.md              Motion craft, CWV targets, Serwist PWA
│   └── LOCAL-DEV.md               Step-by-step local run and Wi-Fi device testing
├── pt-BR/
│   └── LOCAL-DEV.md               Guia de execução local e testes em Português
├── brand/
│   ├── BRAND.md                   Identity, voice rules, typography, colors
│   ├── index.html                 Interactive HTML brand book
│   └── assets/                    icon.svg, lockup(-dark).svg, mark(-dark).svg, og.{en,pt-BR}.png
└── screenshots/
    ├── en/                        landing, join, ticket-waiting, ticket-called, console, display
    └── pt-BR/                     landing, join, ticket-waiting, ticket-called, console, display
```

</details>

---

<table width="100%">
  <tr>
    <td align="left" width="33%"><a href="../scripts/README.md">← Previous: scripts</a></td>
    <td align="center" width="34%"><a href="../README.md">⌂ Repository Home</a> · <a href="#top">↑ Back to top</a></td>
    <td align="right" width="33%"><a href="../README.md">Next: Repository Home (Tour Complete) →</a></td>
  </tr>
</table>
