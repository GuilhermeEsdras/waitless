<a id="top"></a>

<p align="center">
  <a href="../README.md">
    <img src="../docs/brand/assets/icon.svg" alt="Waitless" width="38">
  </a>
</p>

<h1 align="center">contracts</h1>

<p align="center">
  <strong>The handshake between backend, Kafka, and frontend: zero hand-written DTOs, zero silent schema drift.</strong>
</p>

<p align="center">
  <img alt="Apache Avro 1.12" src="https://img.shields.io/badge/Apache_Avro-1.12-E76F00?style=flat-square&logo=apache&logoColor=white">
  <img alt="OpenAPI 3.1" src="https://img.shields.io/badge/OpenAPI-3.1-6BA539?style=flat-square&logo=openapiinitiative&logoColor=white">
  <img alt="Apache Kafka" src="https://img.shields.io/badge/Kafka_Registry-BACKWARD-231F20?style=flat-square&logo=apachekafka&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/openapi--typescript-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Spring Boot" src="https://img.shields.io/badge/Springdoc-6DB33F?style=flat-square&logo=springboot&logoColor=white">
</p>

<p align="center">
  📍 <a href="../README.md">Waitless</a> / <strong>contracts</strong> · Step 3 of 8<br>
  <a href="../apps/api/README.md">api</a> · <a href="../apps/web/README.md">web</a> · <strong>contracts</strong> · <a href="../design/README.md">design</a> · <a href="../build-logic/README.md">build-logic</a> · <a href="../infra/README.md">infra</a> · <a href="../scripts/README.md">scripts</a> · <a href="../docs/README.md">docs</a>
</p>

---

## Table of Contents

- [Why this folder exists](#why-this-folder-exists)
- [Dual contract pipeline](#dual-contract-pipeline)
- [Code highlights from the real contracts](#code-highlights-from-the-real-contracts)
- [QueueEvent anatomy](#queueevent-anatomy)
- [Schema evolution rules](#schema-evolution-rules)

## Why this folder exists

In most multi-language projects, backend teams rename a JSON field or change a nullable type and the
frontend discovers it in production. Even worse, in event-driven systems, changing a Kafka event
shape breaks downstream consumers silently.

`contracts` eliminates both failure modes by making **contracts the Single Source of Truth**:
- **Events (Avro):** [`events/QueueEvent.avsc`](events/QueueEvent.avsc) and [`events/QueueStats.avsc`](events/QueueStats.avsc) drive JVM code generation at compile time via [`build-logic`](../build-logic/README.md) and are enforced by Schema Registry (`Karapace` on Aiven, Confluent locally).
- **REST API (OpenAPI 3.1):** [`openapi/waitless-api.yaml`](openapi/waitless-api.yaml) is checked in Git. Every PR boots real PostgreSQL + Kafka and fails [`OpenApiContractIT.java`](../apps/api/src/test/java/tech/esdras/waitless/OpenApiContractIT.java) if the code drifts by even one nullable property.

> [!IMPORTANT]
> **Privacy by contract (LGPD):** No personal data ever crosses Kafka. `TicketIssued` and
> `TicketCalled` carry ticket numbers (`A042`), never customer names or emails.

## Dual contract pipeline

```mermaid
flowchart LR
  subgraph Events["Event Stream SSOT (Avro)"]
    AVSC["contracts/events/QueueEvent.avsc"] --> AVRO["build-logic AvroGenerate"]
    AVRO --> JVM["Java & Kotlin Event Records"]
    AVSC -.->|BACKWARD check| SR["Karapace / Schema Registry"]
  end

  subgraph HTTP["REST API SSOT (OpenAPI 3.1)"]
    CTRL["Spring Controllers + JSpecify @Nullable"] --> DOCS["/v3/api-docs"]
    DOCS -->|checked by OpenApiContractIT| YAML["contracts/openapi/waitless-api.yaml"]
    YAML -->|pnpm generate| TS["apps/web/lib/api-schema.ts"]
  end
```

## Code highlights from the real contracts

### 1. One ordered Avro union in `events/QueueEvent.avsc`

All events for a given queue share a single record envelope and travel to partition key `queueId`,
guaranteeing strict per-queue ordering from [`events/QueueEvent.avsc`](events/QueueEvent.avsc):

```json
{
  "type": "record",
  "name": "QueueEvent",
  "namespace": "tech.esdras.waitless.contracts.events.v1",
  "doc": "Everything that happens to one queue, keyed by queueId on waitless.queue.events.v1. No personal data: tickets travel as numbers.",
  "fields": [
    { "name": "eventId", "type": { "type": "string", "logicalType": "uuid" } },
    { "name": "queueId", "type": { "type": "string", "logicalType": "uuid" } },
    { "name": "organizationId", "type": { "type": "string", "logicalType": "uuid" } },
    { "name": "sequence", "type": "long" },
    { "name": "occurredAt", "type": { "type": "long", "logicalType": "timestamp-millis" } },
    { "name": "payload", "type": [ "...QueueOpened | TicketIssued | TicketCalled | ..." ] }
  ]
}
```

### 2. Exact nullability from Java records to TypeScript

Notice `nullable` in [`openapi/waitless-api.yaml`](openapi/waitless-api.yaml): Java records annotated
with JSpecify `@Nullable` produce exact `string | null` types in `apps/web` instead of fuzzy optional
fields, and keeping the YAML in sync is one command:

```bash
# Run after changing any Spring controller or response record:
./gradlew :apps:api:test --tests '*OpenApiContractIT' -Popenapi.update

# Regenerate apps/web/lib/api-schema.ts from the updated contract:
pnpm --dir apps/web generate
```

## QueueEvent anatomy

| Field | Type | Role |
|---|---|---|
| `eventId` | `uuid` | Unique event identifier; consumers deduplicate on it |
| `queueId` | `uuid` | Kafka partition key + tenant routing |
| `organizationId` | `uuid` | Organization ownership context |
| `sequence` | `long` | Strictly increasing per-queue counter; gaps trigger snapshot reload |
| `occurredAt` | `timestamp-millis` | Domain timestamp (UTC) |
| `payload` | `union` | Typed variant describing what changed |

<details>
<summary>📦 Inspect all 9 Avro payload variants inside QueueEvent.avsc</summary>

| Event type | Fields | Triggered by |
|---|---|---|
| `QueueOpened` | *(none)* | Creating or reopening a queue |
| `QueuePaused` | *(none)* | Temporarily pausing check-ins |
| `QueueClosed` | *(none)* | Closing or archiving a queue |
| `TicketIssued` | `number: string` | Customer check-in or staff walk-in |
| `TicketCalled` | `number: string`, `desk: string \| null` | Staff pressing **Call next** |
| `TicketRecalled` | `number: string`, `desk: string \| null` | Staff pressing **Call again** |
| `TicketServed` | `number: string` | Customer marked as served |
| `TicketMarkedNoShow` | `number: string` | Customer did not appear |
| `TicketCancelled` | `number: string` | Customer left the line or staff removed ticket |

</details>

<details>
<summary>📊 Inspect QueueStats.avsc fields (waitless.queue.stats.v1)</summary>

| Field | Type | Role |
|---|---|---|
| `queueId` | `uuid` | Partition key and target queue |
| `organizationId` | `uuid` | Organization ownership context |
| `averageServiceSeconds` | `int` | Exponentially weighted moving average (seconds per served ticket) |
| `sampleCount` | `int` | Cumulative completed service samples |
| `updatedAt` | `timestamp-millis` | Timestamp of the serving event that updated the estimate |

</details>

## Schema evolution rules

- **Backward compatible additions only:** add new Avro fields exclusively with `"default"` values (for example `desk` defaults to `null`), so existing `realtime` and `notifications` consumers keep reading seamlessly during rolling deploys.
- **Never rename or drop fields in place:** breaking payload changes require a new namespace version (`v2`) and a new topic suffix (`.v2`).
- **Never hand-edit generated files:** Avro Java sources in `apps/api/build/generated` and TypeScript types in `apps/web/lib/api-schema.ts` are always derived automatically.

---

<table width="100%">
  <tr>
    <td align="left" width="33%"><a href="../apps/web/README.md">← Previous: apps/web</a></td>
    <td align="center" width="34%"><a href="../README.md">⌂ Repository Home</a> · <a href="#top">↑ Back to top</a></td>
    <td align="right" width="33%"><a href="../design/README.md">Next: design →</a></td>
  </tr>
</table>
