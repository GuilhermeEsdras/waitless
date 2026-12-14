<a id="top"></a>

<p align="center">
  <a href="https://lab.esdras.tech/waitless">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://lab.esdras.tech/waitless/api/cover?theme=dark&amp;lang=pt-BR">
      <source media="(prefers-color-scheme: light)" srcset="https://lab.esdras.tech/waitless/api/cover?theme=light&amp;lang=pt-BR">
      <img src="https://lab.esdras.tech/waitless/api/cover?theme=dark&amp;lang=pt-BR" alt="Waitless: saia da fila, sem perder a vez. Fila virtual para barbearias, clínicas e ações comunitárias." width="100%">
    </picture>
  </a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/assets/lockup-dark.svg">
    <img src="docs/brand/assets/lockup.svg" alt="Waitless" height="44">
  </picture>
</p>

<h3 align="center">Saia da fila. Sem perder a vez.</h3>

<p align="center">
  Uma fila virtual de código aberto para lugares pequenos.<br>
  Senha por QR Code no celular, um toque para chamar a próxima e qualquer TV como painel.
</p>

<p align="center">
  <a href="https://lab.esdras.tech/waitless"><img alt="Abrir o app" src="https://img.shields.io/badge/Abrir_o_app-2f4ae0?style=for-the-badge"></a>
  <a href="https://lab.esdras.tech/waitless/join/DEMO42"><img alt="Testar a fila de demonstração" src="https://img.shields.io/badge/Fila_de_demonstra%C3%A7%C3%A3o-0e1525?style=for-the-badge"></a>
  <a href="docs/pt-BR/LOCAL-DEV.md"><img alt="Rodar localmente" src="https://img.shields.io/badge/Rodar_localmente-f8f9fb?style=for-the-badge&labelColor=f8f9fb&color=f8f9fb"></a>
</p>

<p align="center">
  <img alt="Java 25" src="https://img.shields.io/badge/Java-25-E76F00?logo=openjdk&logoColor=white">
  <img alt="Spring Boot 4.2" src="https://img.shields.io/badge/Spring_Boot-4.2-6DB33F?logo=springboot&logoColor=white">
  <img alt="Kotlin 2.5" src="https://img.shields.io/badge/Kotlin-2.5-7F52FF?logo=kotlin&logoColor=white">
  <img alt="Go 1.26" src="https://img.shields.io/badge/Go-1.26-00ADD8?logo=go&logoColor=white">
  <img alt="Apache Kafka" src="https://img.shields.io/badge/Apache_Kafka-4-231F20?logo=apachekafka&logoColor=white">
  <img alt="PostgreSQL 18" src="https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white">
  <img alt="Next.js 16.5" src="https://img.shields.io/badge/Next.js-16.5-000000?logo=nextdotjs&logoColor=white">
  <a href="LICENSE"><img alt="Licença MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-2f4ae0"></a>
</p>

<p align="center">
  <a href="https://lab.esdras.tech/waitless/status"><img alt="Status da API" src="https://lab.esdras.tech/waitless/api/badge/status"></a>
  <a href="https://lab.esdras.tech/waitless/join/DEMO42"><img alt="Fila Demo ao Vivo" src="https://lab.esdras.tech/waitless/api/badge/DEMO42"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <strong>Português (Brasil)</strong>
</p>

---

## Índice

- [O que é](#o-que-é)
- [Telas](#telas)
- [Já funciona](#já-funciona)
- [Por que é interessante de construir](#por-que-é-interessante-de-construir)
- [Como as peças se encaixam](#como-as-peças-se-encaixam)
- [Tecnologias](#tecnologias)
- [Design system](#design-system)
- [Rodar localmente](#rodar-localmente)
- [Deploy](#deploy)
- [Tour guiado pelo código](#tour-guiado-pelo-código)
- [Documentação](#documentação)
- [Licença](#licença)

## O que é

A pessoa lê um QR Code, recebe a senha no celular e segue a vida. O celular mostra quantas
pessoas estão na frente e avisa quando chega a vez dela. Quem atende chama a próxima senha com um
toque, de qualquer celular ou notebook, e qualquer TV com navegador vira o painel de "chamando
agora". Sem app para instalar, sem cadastro para o cliente, sem equipamento para comprar.

Feito para lugares pequenos que têm fila todo dia: barbearias, postos de saúde, bancos de
alimentos, food trucks, eventos comunitários.

## Telas

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/pt-BR/join.png" alt="Entrar na fila pelo QR Code" width="240"><br><sub><b>Entrar</b>: lê o QR, digita o primeiro nome se quiser, pega a senha</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/pt-BR/ticket-waiting.png" alt="Senha esperando com pessoas na frente" width="240"><br><sub><b>Espere onde quiser</b>: a senha se atualiza ao vivo</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/pt-BR/ticket-called.png" alt="Tela de sua vez" width="240"><br><sub><b>Sua vez</b>: a tela fica azul, vibra e toca</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/pt-BR/console.png" alt="Painel do atendente"><br><sub><b>Painel do atendente</b>: chamar próximo, chamar de novo, atendido, ausente</sub></td>
    <td align="center" width="50%"><img src="docs/screenshots/pt-BR/display.png" alt="Painel da TV"><br><sub><b>Painel da TV</b>: quem está sendo atendido, as próximas e um QR Code para entrar</sub></td>
  </tr>
  <tr>
    <td align="center" colspan="2"><img src="docs/screenshots/pt-BR/dashboard.png" alt="Painel do negócio"><br><sub><b>Painel do negócio</b>: cada fila é um bilhete, com quem espera, quem está em cada guichê e os últimos sete dias</sub></td>
  </tr>
</table>

<p align="center"><img src="docs/screenshots/pt-BR/landing.png" alt="Página inicial" width="85%"></p>

## Já funciona

- [x] Criar uma fila em segundos, com QR Code, link do atendente e link da TV
- [x] Pegar senha sem cadastro; repetir o pedido nunca cria uma segunda senha
- [x] Chamar próximo, chamar de novo, atendido, ausente, remover, encaixe; pausar, reabrir e encerrar a fila
- [x] Celulares, painéis de atendente e TVs se atualizam em cerca de um segundo via Server-Sent Events (com contagem de pessoas vendo a fila)
- [x] Contas, locais, edição de estabelecimento, guichês/mesas pré-cadastrados, papéis e convite por e-mail ([roadmap](docs/ROADMAP.md), fase 3)
- [x] Pareamento de TV com código curto, pôster QR imprimível (A4/Carta) e histórico de atendimentos recentes
- [x] Notificações Web Push ("faltam 3" e "é a sua vez") com tópicos de retry/DLT, PWA instalável com Serwist, página offline, Background Sync e limpeza automática LGPD (fase 4)
- [x] Skeleton loaders acessíveis em todas as telas com carregamento do backend e páginas 404/500 da marca
- [x] Uma fila de demonstração pública (`DEMO42`) atendida por um robô
- [x] Suíte Playwright E2E conduzindo notebooks, TVs e celulares ao vivo, sem recarregar a página
- [x] Inglês e português do Brasil, tema claro e escuro
- [x] SEO e páginas de casos de uso ([roadmap](docs/ROADMAP.md), fase 5)
- [x] Estimativas de espera (`insights`) com Kafka Streams (`EWMA` ao vivo via SSE) e cache AOT do Java 25 para cold starts mais rápidos
- [x] Route Handlers em Go 1.26 (`route.go`) no Next.js 16.5 servindo [`/status`](https://lab.esdras.tech/waitless/status) e badges SVG ao vivo
- [x] Traces OpenTelemetry passando pelo Kafka e [testes de carga](load/README.md): uma chamada chega a 1.000 telas abertas em 58 ms (p95, num único notebook)

## Por que é interessante de construir

O produto é simples. Mantê-lo correto, não:

| Problema | Como o Waitless resolve |
|---|---|
| Centenas de pessoas leem o QR ao mesmo tempo | O número sai de um único `INSERT ... ON CONFLICT DO UPDATE ... RETURNING` atômico: sem repetição, sem buraco |
| Dois guichês apertam **Chamar próximo** juntos | `SELECT ... FOR UPDATE SKIP LOCKED`: cada guichê pega uma senha diferente, ninguém espera lock |
| Rede móvel ruim repete pedidos | Chave de idempotência em todo comando; a mesma chave devolve a mesma senha |
| Celular dorme, reconecta, perde eventos | Snapshot mais fluxo de eventos com `sequence` por fila; quem consome ignora o que já aplicou |
| Um evento nunca pode se perder nem ser aplicado duas vezes | Outbox transacional (Spring Modulith) repassado ao Kafka com contratos Avro |
| Gateways de push lentos não podem travar o atendente | Consumidor `notifications` isolado com tópico único de retry e DLT |

## Como as peças se encaixam

```mermaid
flowchart LR
  D["Celulares · TV · Atendentes"] -->|REST| C["core<br/>Java · Spring Modulith"]
  C -->|outbox| K{{"Kafka · Avro"}}
  K --> R["realtime<br/>Kotlin · SSE"] -->|ao vivo| D
  K --> N["notifications<br/>Kotlin · Web Push"] -->|push| D
  C --> P[(PostgreSQL)]
  K --> I["insights<br/>Kafka Streams"]
  I -->|queue.stats| K
```

Um único deploy Spring Boot (monólito modular, com as fronteiras dos módulos verificadas pelo
Spring Modulith e pelo ArchUnit), hexagonal dentro de cada módulo. Mais em
[Arquitetura](docs/en/ARCHITECTURE.md) e [Decisões](docs/en/DECISIONS.md) (em inglês).

<details>
<summary>Como funcionam a capa e os badges SVG ao vivo</summary>

O banner animado no topo e os badges de status logo abaixo são gerados na hora por **Route Handlers em Go 1.26 (`route.go`)** rodando junto com o Next.js 16.5 na Vercel:

- [`GET /api/cover`](apps/web/app/api/cover/route.go) consulta a fila `DEMO42` e `/actuator/health` em paralelo com goroutines e devolve um SVG puro animado só com CSS `@keyframes` (sem JavaScript, com cache de 30s na borda).
- [`GET /api/badge/[code]`](apps/web/app/api/badge/[code]/route.go) reaproveita o mesmo código em Go para servir os badges ao vivo de `status` e `DEMO42`.

</details>

## Tecnologias

<p>
  <img alt="Java 25" src="https://img.shields.io/badge/Java_25-E76F00?style=flat-square&logo=openjdk&logoColor=white">
  <img alt="Spring Boot 4.2" src="https://img.shields.io/badge/Spring_Boot_4.2-6DB33F?style=flat-square&logo=springboot&logoColor=white">
  <img alt="Kotlin 2.5" src="https://img.shields.io/badge/Kotlin_2.5-7F52FF?style=flat-square&logo=kotlin&logoColor=white">
  <img alt="Apache Kafka 4" src="https://img.shields.io/badge/Apache_Kafka_4-231F20?style=flat-square&logo=apachekafka&logoColor=white">
  <img alt="PostgreSQL 18" src="https://img.shields.io/badge/PostgreSQL_18-4169E1?style=flat-square&logo=postgresql&logoColor=white">
  <img alt="Flyway" src="https://img.shields.io/badge/Flyway-CC0200?style=flat-square&logo=flyway&logoColor=white">
  <img alt="Next.js 16.5" src="https://img.shields.io/badge/Next.js_16.5-000000?style=flat-square&logo=nextdotjs&logoColor=white">
  <img alt="Go 1.26" src="https://img.shields.io/badge/Go_1.26-00ADD8?style=flat-square&logo=go&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React_19-149ECA?style=flat-square&logo=react&logoColor=white">
  <img alt="TypeScript 5.9" src="https://img.shields.io/badge/TypeScript_5.9-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white">
  <img alt="Base UI" src="https://img.shields.io/badge/Base_UI-000000?style=flat-square">
  <img alt="Motion" src="https://img.shields.io/badge/Motion-FFF312?style=flat-square&logo=framer&logoColor=black">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white">
  <img alt="Serwist PWA" src="https://img.shields.io/badge/Serwist_PWA-5A0FC8?style=flat-square&logo=pwa&logoColor=white">
  <img alt="Playwright" src="https://img.shields.io/badge/Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white">
  <img alt="Vercel" src="https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white">
  <img alt="Render" src="https://img.shields.io/badge/Render-000000?style=flat-square&logo=render&logoColor=white">
  <img alt="Aiven" src="https://img.shields.io/badge/Aiven-FF3554?style=flat-square&logo=aiven&logoColor=white">
</p>

| Camada | Tecnologia |
|---|---|
| Escrita | Java 25, Spring Boot 4.2, Spring Modulith, JdbcClient, Flyway, PostgreSQL |
| Eventos | Apache Kafka 4 (KRaft), Avro, Schema Registry (Karapace na nuvem) |
| Tempo real e push | Kotlin 2.5, Spring MVC com virtual threads, Server-Sent Events, Web Push (VAPID) |
| Web e PWA | Next.js 16.5 (Node + Go 1.26 `route.go`), React 19, TypeScript, Tailwind CSS 4, Base UI, Motion, next-intl, Serwist, Three.js, GSAP |
| Qualidade | JUnit 5, Testcontainers (PostgreSQL e Kafka de verdade), ArchUnit, testes do Spring Modulith, Playwright, Vitest, Storybook, Oxlint, Error Prone |
| Entrega | Docker, Vercel (web), Render (API), Aiven (Kafka e PostgreSQL gerenciados) |

## Design system

<a href="https://lab.esdras.tech/waitless/design-system/index.html">
  <img src="apps/web/.storybook/static/cover.pt-BR.png" alt="Design system do Waitless: um botão, uma senha, um console, a estrutura de uma página e uma tela inteira em fila, cada um maior que o anterior." width="100%">
</a>

**[Abrir o design system ao vivo →](https://lab.esdras.tech/waitless/design-system/index.html)**

Cada parte de cada tela, organizada com [Atomic Design](https://atomicdesign.bradfrost.com) e funcionando ao vivo com o
código do próprio produto. Troque o tema ou o idioma e tudo acompanha, até a moldura do Storybook.

| Nível | O que é | Pode usar |
|---|---|---|
| [Átomos](apps/web/components/atoms) | Um botão, um ponto, o símbolo | Outros átomos |
| [Moléculas](apps/web/components/molecules) | Uma senha, um campo, um menu | Átomos e moléculas |
| [Organismos](apps/web/components/organisms) | O palco do console, o cartão de uma fila | Tudo acima |
| [Modelos](apps/web/components/templates) | A estrutura de uma página, antes do conteúdo | Tudo acima |
| [Páginas](apps/web/app) | As telas reais | Tudo |

O linter recusa uma importação que sobe de nível. Cada história também é um teste: abre em um navegador real, em dois
temas e dois idiomas, roda as interações, e um problema de acessibilidade reprova o build. As páginas usam uma barbearia
de exemplo guardada na memória, então chamar o próximo funciona ali mesmo
([como é feito](apps/web/README.md#design-system)).

## Rodar localmente

Precisa de um container runtime, do [mise](https://mise.jdx.dev) (instala JDK 25, Node 24 e Go 1.26) e do pnpm.

```bash
git clone https://github.com/GuilhermeEsdras/waitless.git && cd waitless
scripts/up.sh                         # containers, ferramentas, dependências da web
./gradlew :apps:api:bootRun           # API  -> http://localhost:8080
pnpm --dir apps/web dev               # web  -> http://localhost:3000/waitless
```

| Guia | O que tem |
|---|---|
| [Rodar localmente e testar em vários dispositivos](docs/pt-BR/LOCAL-DEV.md) | Passo a passo, arquivos para criar, dois ou mais celulares no seu Wi-Fi, o que conferir |

Para liberar espaço quando não estiver usando: `scripts/sleep.sh` para tudo e
`scripts/clean.sh` remove o que pode ser refeito (vai para a Lixeira).

## Deploy

| Peça | Onde roda | Detalhes |
|---|---|---|
| Web | Vercel | Páginas Next.js; API e SSE vão direto para a API, nunca por funções serverless |
| API | Render | Uma imagem Docker, cerca de 512 MB de RAM, health check em `/actuator/health` |
| Kafka + Schema Registry | Aiven | TLS e SASL/SCRAM, contratos Avro verificados pelo Karapace, no máximo 5 tópicos |
| PostgreSQL | Aiven | TLS, schemas versionados pelo Flyway (`core`, `notifications`) |

## Tour guiado pelo código

Cada diretório principal possui um README interconectado (em inglês) com diagramas de arquitetura,
tabelas de referência e navegação Anterior / Próximo. Comece no Passo 1 ou vá direto para qualquer parada:

> **[Começar o tour pelo código: `apps/api` →](apps/api/README.md)**

| Passo | Diretório | Papel | O que há no README (em inglês) |
|---|---|---|---|
| 1 de 8 | [`apps/api`](apps/api/README.md) | Monólito backend | Módulos Spring Modulith, fluxo de comandos, API HTTP, Flyway `V1..V8`, tópicos Kafka |
| 2 de 8 | [`apps/web`](apps/web/README.md) | Frontend e PWA | Telas App Router, hook SSE, service worker Serwist, i18n, Playwright E2E |
| 3 de 8 | [`contracts`](contracts/README.md) | SSOT de contratos | Schema Avro `QueueEvent`, contrato OpenAPI 3.1, regras de evolução |
| 4 de 8 | [`design`](design/README.md) | Sistema visual | Paleta em `tokens.json`, tipografia, espaçamento, movimento e geração de CSS |
| 5 de 8 | [`build-logic`](build-logic/README.md) | Build e CI | Plugins de convenção Gradle, catálogo de versões e workflows do GitHub Actions |
| 6 de 8 | [`infra`](infra/README.md) | Serviços locais | Stack Docker Compose (PostgreSQL, Kafka, Schema Registry, Mailpit, Grafana LGTM) |
| 7 de 8 | [`scripts`](scripts/README.md) | Rotina diária | Scripts `up`, `sleep`, `clean`, execução contra nuvem e env do Render |
| 8 de 8 | [`docs`](docs/README.md) | Base de docs | Produto, arquitetura, decisões, brand book, guias e capturas de tela |

<details>
<summary>Expandir árvore completa do repositório</summary>

```text
waitless
├── .github/workflows          Pipelines de CI: api, web e Playwright e2e completo
├── apps
│   ├── api                    Monólito modular Spring Boot 4 (Java 25 + Kotlin 2.5)
│   │   └── src/main
│   │       ├── java/.../identity        Contas, link mágico, Google OAuth2, sessões
│   │       ├── java/.../organizations   Organizações, locais, papéis e convites
│   │       ├── java/.../queueing        Filas, senhas, guichês, TVs, relay outbox, retenção
│   │       ├── java/.../insights        Topologia Kafka Streams EWMA e estado em memória
│   │       ├── kotlin/.../realtime      Consumidor Kafka, presença de espectadores, SSE
│   │       ├── kotlin/.../notifications Consumidor Kafka com retry/DLT e Web Push (VAPID)
│   │       └── resources/db/migration   Migrações Flyway V1 até V10
│   └── web                    Next.js 16.5 App Router (TypeScript + Go 1.26 route.go) + Serwist PWA
│       ├── app                Telas, página de status, offline/erro e rotas Go de status e badges SVG
│       ├── internal/waitlessapi Pacote Go compartilhado para sondas e renderização de badges SVG
│       ├── components         Header, skeletons, console, painel TV, locais e landing
│       ├── worker             Código do service worker (precache, Background Sync, Web Push)
│       ├── lib                Cliente tipado da API, hook SSE, tema, armazenamento local
│       ├── messages           Textos em en.json e pt-BR.json
│       └── e2e                Testes Playwright com vários dispositivos
├── contracts                  Schema Avro QueueEvent e contrato OpenAPI 3.1
├── design                     Tokens de design como fonte única (tokens.json)
├── build-logic                Plugins de convenção Gradle (spring-app, avro)
├── gradle                     Catálogo de versões (libs.versions.toml) e wrapper
├── infra                      Stack Docker Compose para desenvolvimento local
├── scripts                    Ajudas para o dia a dia e deploy
└── docs                       Produto, arquitetura, decisões, guias, marca, screenshots
```

</details>

## Documentação

| | Português | English |
|---|---|---|
| Rodar localmente, testar em dispositivos | [LOCAL-DEV](docs/pt-BR/LOCAL-DEV.md) | [LOCAL-DEV](docs/en/LOCAL-DEV.md) |
| Produto | | [PRODUCT](docs/en/PRODUCT.md) |
| Arquitetura | | [ARCHITECTURE](docs/en/ARCHITECTURE.md) |
| Princípios de engenharia | | [ENGINEERING-PRINCIPLES](docs/en/ENGINEERING-PRINCIPLES.md) |
| Experiência e movimento | | [EXPERIENCE](docs/en/EXPERIENCE.md) |
| Decisões | | [DECISIONS](docs/en/DECISIONS.md) |
| Roadmap | | [ROADMAP](docs/ROADMAP.md) |
| Marca | | [BRAND](docs/brand/BRAND.md), [brand book](docs/brand/index.html) |

## Licença

[MIT](LICENSE). Feito por [Guilherme Esdras](https://developer.esdras.tech).

<p align="center">
  <img src="docs/brand/assets/icon.svg" alt="" width="40"><br>
  <sub>Saia da fila. Sem perder a vez.</sub><br><br>
  <a href="#top">↑ Voltar ao topo</a>
</p>
