<p align="center">
  <img src="docs/brand/assets/og.pt-BR.png" alt="Waitless: saia da fila, sem perder a vez. Fila virtual grátis para barbearias, clínicas e ações comunitárias." width="100%">
</p>

<p align="center">
  <a href="README.md">English</a> · <strong>Português (Brasil)</strong>
</p>

# Waitless

**Saia da fila. Sem perder a vez.**

Uma fila virtual grátis e de código aberto para lugares pequenos: barbearias, postos de saúde,
bancos de alimentos, food trucks. A pessoa lê um QR Code, recebe a senha no celular e segue a
vida. O celular mostra quantas pessoas faltam e avisa quando chega a vez dela. Quem atende chama
a próxima senha com um toque, e qualquer TV com navegador vira o painel de "chamando agora".

> [!NOTE]
> Em construção. Produto, arquitetura e marca estão definidos; o código está sendo feito em
> fases ([roadmap](docs/ROADMAP.md)).

## Por que é interessante de construir

O produto é simples. Mantê-lo correto, não:

- **Nenhuma senha emitida duas vezes, sem buracos**, com centenas de pessoas lendo o QR ao mesmo tempo.
- **Dois guichês apertando "chamar próxima" juntos nunca pegam a mesma senha** (`FOR UPDATE SKIP LOCKED`).
- **Celulares, TV e atendentes ficam sincronizados** em redes móveis instáveis, depois de o
  celular dormir ou reconectar (snapshot + fluxo de eventos com sequência por fila).
- **Eventos nunca se perdem nem têm efeito duplicado** (outbox transacional, consumidores idempotentes).

## Documentação

A documentação técnica está em inglês:
[Produto](docs/en/PRODUCT.md) · [Arquitetura](docs/en/ARCHITECTURE.md) ·
[Princípios de engenharia](docs/en/ENGINEERING-PRINCIPLES.md) · [Experiência](docs/en/EXPERIENCE.md) · [Custos](docs/en/COSTS.md) · [Setup](docs/en/SETUP.md) · [Decisões](docs/en/DECISIONS.md) ·
[Roadmap](docs/ROADMAP.md) · [Marca](docs/brand/BRAND.md)

## Licença

[MIT](LICENSE). Feito por [Guilherme Esdras](https://developer.esdras.tech).
