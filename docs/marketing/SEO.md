# SEO plan

Two markets with different words for the same thing. English searches say "virtual queue";
Brazilian searches say "senha", "chamador de senha" and "painel de senha". Each locale gets its
own copy, not a translation of the other's keywords.

## Search intent and keywords

| Intent | English | Português (Brasil) |
|---|---|---|
| Main | free virtual queue, virtual queue system | fila virtual grátis, sistema de senha para atendimento |
| Hardware replacement | take a number system, digital ticket queue | chamador de senha online, painel de senha para TV |
| By business | waitlist app for barbershop, clinic queue management | fila virtual para barbearia, senha digital para clínica |
| Community | queue for food bank, event line management | fila para doação, organizar fila de evento |

Keyword volumes aren't measured yet; check them in Google Search Console after launch and adjust.

## Pages and tags

| Path | Title (≤ 60) | Meta description (≤ 155) |
|---|---|---|
| `/` | Waitless: a free virtual queue for small places | People scan a QR code, get a ticket on their phone and leave the line. Free for barbershops, clinics and community events. |
| `/pt-br` | Waitless: fila virtual e chamador de senha grátis | Seu cliente lê um QR Code, recebe a senha no celular e sai da fila. Grátis para barbearias, clínicas e ações comunitárias. |
| `/for/barbershops` | Free waitlist app for barbershops | Waitless | Customers take a ticket from a QR code and come back when it's their turn. No app, no fees. |
| `/pt-br/para/barbearias` | Fila virtual grátis para barbearia | Waitless | O cliente pega a senha pelo QR Code e volta na hora certa. Sem app, sem mensalidade. |
| `/for/clinics`, `/pt-br/para/clinicas` | (same pattern) | (same pattern) |
| `/for/community`, `/pt-br/para/acoes-comunitarias` | (same pattern) | (same pattern) |
| `/docs` | How Waitless works: architecture and engineering | Kafka, Spring Boot and real-time updates behind a free virtual queue. |

Use-case pages are real pages with their own copy, a photo of that kind of place and its own FAQ.
No city × business page matrix: a city page only exists when a real place in that city uses
Waitless.

## Technical

- **Rendering:** the landing and use-case pages are static (prerendered). The app pages
  (`/join`, `/t`, `/app`, `/display`) are `noindex` and listed as `Disallow` in `robots.txt`.
- **hreflang:** `en`, `pt-BR` and `x-default` on every public page, plus a self-referencing
  canonical.
- **Sitemap:** generated at build time from the routes, with both locales.
- **Structured data:** `SoftwareApplication` (`applicationCategory: BusinessApplication`,
  `operatingSystem: Web`, `offers.price: 0`) and `Organization`. `FAQPage` markup is fine for
  meaning, but Google no longer shows FAQ rich results for most sites, so don't expect them.
- **Social:** `og.en.png` and `og.pt-BR.png` (1200 × 630) per locale, `twitter:card =
  summary_large_image`.
- **Performance:** fonts self-hosted, the display face subset to digits and capitals and
  preloaded; no client JavaScript on the landing except the demo ticket island. Targets:
  LCP < 2.0 s and INP < 200 ms on a mid-range Android over 4G, measured with Lighthouse and the
  Chrome UX Report once there is traffic.
- **Accessibility helps SEO:** one `h1` per page, real headings, alt text that describes,
  links with meaningful text.

## Off-page (honest, small)

- GitHub repository with a clear description and topics.
- Listing on open-source directories once it's live.
- A real story beats backlinks: a post about the first place using it, with their permission.
