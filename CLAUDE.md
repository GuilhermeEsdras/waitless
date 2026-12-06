# Waitless: working agreement

Read `docs/en/PRODUCT.md`, `docs/en/ARCHITECTURE.md` and `docs/en/ENGINEERING-PRINCIPLES.md`
before changing code. `docs/ROADMAP.md` says which phase is current.

## Language

- Everything in the repository is in **English**: code, identifiers, comments, commit messages,
  branch names, PR text, docs in `docs/en`.
- User-facing text lives only in `apps/web/messages/{en,pt-BR}.json`. English is the source;
  every key exists in both files.
- UI copy follows `docs/brand/BRAND.md` (voice). **No em dashes or en dashes in any copy.**

## Git

- Branches: `feat/…`, `fix/…`, `refactor/…`, `test/…`, `docs/…`, `chore/…`, kebab-case.
- Commits: Conventional Commits, imperative, short, one change each. **No AI attribution
  trailers** (no `Co-Authored-By`).
- Never commit, push, merge or deploy without the owner's explicit OK.

## Code

- SSOT: events from `contracts/events/*.avsc`, API types from `contracts/openapi`, versions from
  `gradle/libs.versions.toml`, design from `design/tokens.json`. Never hand-edit a generated file.
- Hexagonal: the domain and use cases import no Spring, JPA or Kafka classes.
- Every Kafka consumer is idempotent (last applied `sequence` per queue).
- Tests use real PostgreSQL and Kafka through Testcontainers. No H2.
- Pin exact versions. Upgrades go in their own PR.
- No secrets in the repository; `.env.example` holds fake values.

## Design and copy skills

Use the skills in `.claude/skills` (copied from the owner's skills setup, not committed):
`frontend-design`, `design-taste-frontend`, `impeccable`, `high-end-visual-design`,
`ui-ux-pro-max`, `tailwind-design-system`, `web-design-guidelines` for UI; Emil Kowalski's
skills (`emil-design-eng`, `animate`, `choreograph`, `animation-performance`, `apple-design`,
`gestures`, `pick-ui-library`, `find-animation-opportunities`, `review-animations`, `break-ui`,
`fix-layout-shift`, `learn-taste`) and the `gsap-*` skills for motion, following
`docs/en/EXPERIENCE.md`;
`copywriting`, `landing-page-copywriter`, `marketing-psychology` for copy; `seo-audit`,
`programmatic-seo` for SEO; `better-i18n` for translations; `tdd` and
`improve-codebase-architecture` for code. The brand in `docs/brand` wins over any skill default.

## Cost rule

Everything must run for $0 with no credit card (`docs/en/COSTS.md`): web on Vercel Hobby, API on
Render Free as one Spring Boot app, Kafka and PostgreSQL on Aiven Free. No API or SSE through
Vercel functions, at most 5 Kafka topics, the API must fit in about 512 MB of RAM, no new paid
service without the owner's OK.

## Local setup

Needs a container runtime (Docker Desktop, OrbStack or Colima), a JDK (latest LTS), Node LTS and
pnpm. `infra/compose.yaml` starts Kafka, Schema Registry, PostgreSQL, Mailpit and Grafana for
local development only. Step by step: `docs/en/SETUP.md`.
