<p align="center">
  <a href="https://waitless-esdras.vercel.app/waitless">
    <img src="docs/brand/assets/og.pt-BR.png" alt="Waitless: saia da fila, sem perder a vez. Fila virtual para barbearias, clínicas e ações comunitárias." width="100%">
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
  <a href="https://waitless-esdras.vercel.app/waitless"><img alt="Abrir o app" src="https://img.shields.io/badge/Abrir_o_app-2f4ae0?style=for-the-badge"></a>
  <a href="https://waitless-esdras.vercel.app/waitless/join/DEMO42"><img alt="Testar a fila de demonstração" src="https://img.shields.io/badge/Fila_de_demonstra%C3%A7%C3%A3o-0e1525?style=for-the-badge"></a>
  <a href="docs/pt-BR/LOCAL-DEV.md"><img alt="Rodar localmente" src="https://img.shields.io/badge/Rodar_localmente-f8f9fb?style=for-the-badge&labelColor=f8f9fb&color=f8f9fb"></a>
</p>

<p align="center">
  <img alt="Java 25" src="https://img.shields.io/badge/Java-25-E76F00?logo=openjdk&logoColor=white">
  <img alt="Spring Boot 4.2" src="https://img.shields.io/badge/Spring_Boot-4.2-6DB33F?logo=springboot&logoColor=white">
  <img alt="Kotlin 2.5" src="https://img.shields.io/badge/Kotlin-2.5-7F52FF?logo=kotlin&logoColor=white">
  <img alt="Apache Kafka" src="https://img.shields.io/badge/Apache_Kafka-4-231F20?logo=apachekafka&logoColor=white">
  <img alt="PostgreSQL 18" src="https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white">
  <a href="LICENSE"><img alt="Licença MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-2f4ae0"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <strong>Português (Brasil)</strong>
</p>

---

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
</table>

<p align="center"><img src="docs/screenshots/pt-BR/landing.png" alt="Página inicial" width="85%"></p>

## Já funciona

- [x] Criar uma fila em segundos, com QR Code, link do atendente e link da TV
- [x] Pegar senha sem cadastro; repetir o pedido nunca cria uma segunda senha
- [x] Chamar próximo, chamar de novo, atendido, ausente, remover, encaixe; pausar, reabrir e encerrar a fila
- [x] Celulares, painéis de atendente e TVs se atualizam em cerca de um segundo via Server-Sent Events
- [x] Uma fila de demonstração pública (`DEMO42`) atendida por um robô
- [x] Inglês e português do Brasil, tema claro e escuro
- [ ] Contas, locais e convite de atendentes ([roadmap](docs/ROADMAP.md), fase 3)
- [ ] Notificações push e app instalável (fase 4)

## Por que é interessante de construir

O produto é simples. Mantê-lo correto, não:

| Problema | Como o Waitless resolve |
|---|---|
| Centenas de pessoas leem o QR ao mesmo tempo | O número sai de um único `INSERT ... ON CONFLICT DO UPDATE ... RETURNING` atômico: sem repetição, sem buraco |
| Dois guichês apertam **Chamar próximo** juntos | `SELECT ... FOR UPDATE SKIP LOCKED`: cada guichê pega uma senha diferente, ninguém espera lock |
| Rede móvel ruim repete pedidos | Chave de idempotência em todo comando; a mesma chave devolve a mesma senha |
| Celular dorme, reconecta, perde eventos | Snapshot mais fluxo de eventos com `sequence` por fila; quem consome ignora o que já aplicou |
| Um evento nunca pode se perder nem ser aplicado duas vezes | Outbox transacional (Spring Modulith) repassado ao Kafka com contratos Avro |

## Como as peças se encaixam

```mermaid
flowchart LR
  D[Celulares · TV · atendentes] -->|REST| C[core<br/>Java · Spring Modulith]
  C -->|outbox| K{{Kafka · Avro}}
  K --> R[realtime<br/>Kotlin · SSE] -->|ao vivo| D
  C --> P[(PostgreSQL)]
  K -.-> N[notifications<br/>Kotlin · Web Push<br/><i>fase 4</i>]
  K -.-> I[insights<br/>Kafka Streams<br/><i>fase 6</i>]
```

Um único deploy Spring Boot (monólito modular, com as fronteiras dos módulos verificadas pelo
Spring Modulith e pelo ArchUnit), hexagonal dentro de cada módulo. Mais em
[Arquitetura](docs/en/ARCHITECTURE.md) e [Decisões](docs/en/DECISIONS.md) (em inglês).

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Escrita | Java 25, Spring Boot 4.2, Spring Modulith, JdbcClient, Flyway, PostgreSQL |
| Eventos | Apache Kafka (KRaft), Avro, Schema Registry (Karapace na nuvem) |
| Tempo real | Kotlin, Spring MVC com virtual threads, Server-Sent Events |
| Web | Next.js 16, React 19, TypeScript, Tailwind CSS 4, next-intl |
| Qualidade | JUnit 5, Testcontainers (PostgreSQL e Kafka de verdade), ArchUnit, testes do Spring Modulith |
| Entrega | Docker, Vercel (web), Render (API), Aiven (Kafka e PostgreSQL gerenciados) |

## Rodar localmente

Precisa de um container runtime, do [mise](https://mise.jdx.dev) (instala JDK 25 e Node 24) e do pnpm.

```bash
git clone https://github.com/GuilhermeEsdras/waitless.git && cd waitless
scripts/up.sh                         # containers, ferramentas, dependências da web
./gradlew :apps:api:bootRun           # API  → http://localhost:8080
pnpm --dir apps/web dev               # web  → http://localhost:3000/waitless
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
| PostgreSQL | Aiven | TLS, schema versionado pelo Flyway |

## Estrutura

```text
waitless
├── apps
│   ├── api                      Monólito modular Spring Boot 4 (Java 25 + Kotlin)
│   │   └── src/main
│   │       ├── java/…/queueing     Filas e senhas: domínio, casos de uso, adaptadores (hexagonal)
│   │       ├── java/…/organizations Dono de cada fila
│   │       ├── kotlin/…/realtime   Consumidor Kafka e distribuição por Server-Sent Events
│   │       └── resources/db        Migrações Flyway
│   └── web                      Next.js 16: página inicial, entrar, senha, atendente, TV
│       ├── app                     Uma pasta por tela (App Router)
│       ├── lib                     Cliente da API, hook de SSE, armazenamento local
│       └── messages                Textos em en e pt-BR
├── contracts/events             Schemas Avro: a fonte única dos eventos
├── design/tokens.json           Cores, tipografia, espaçamento e movimento da web e da marca
├── build-logic                  Plugins de convenção do Gradle (app Spring, geração Avro)
├── gradle/libs.versions.toml    Todas as versões de dependências, num lugar só
├── infra/compose.yaml           PostgreSQL, Kafka, Schema Registry e outros para rodar localmente
├── scripts                      up, sleep, clean e ajudas de deploy
└── docs                         Produto, arquitetura, decisões, guias, marca, screenshots
```

| Pasta | Leia (em inglês) |
|---|---|
| `apps/api` | [apps/api/README.md](apps/api/README.md): módulos, fluxo de um comando, API HTTP, testes |
| `apps/web` | [apps/web/README.md](apps/web/README.md): telas, tempo real, idiomas, scripts |
| `contracts` | [contracts/README.md](contracts/README.md): o evento, seus campos, regras para mudar |
| `design` | [design/README.md](design/README.md): tokens de design e como viram CSS |
| `build-logic` | [build-logic/README.md](build-logic/README.md): convenções do Gradle |
| `infra` | [infra/README.md](infra/README.md): serviços locais e portas |
| `scripts` | [scripts/README.md](scripts/README.md): cada ajuda e suas opções |
| `docs` | [docs/README.md](docs/README.md): o que cada documento cobre |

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
  <sub>Saia da fila. Sem perder a vez.</sub>
</p>
