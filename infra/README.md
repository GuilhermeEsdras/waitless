<a id="top"></a>

<p align="center">
  <a href="../README.md">
    <img src="../docs/brand/assets/icon.svg" alt="Waitless" width="38">
  </a>
</p>

<h1 align="center">infra</h1>

<p align="center">
  <strong>Everything Waitless needs on one laptop: PostgreSQL, KRaft Kafka, Schema Registry, Mailpit, and Grafana LGTM for $0.</strong>
</p>

<p align="center">
  <img alt="Docker Compose" src="https://img.shields.io/badge/Docker_Compose-2496ED?style=flat-square&logo=docker&logoColor=white">
  <img alt="PostgreSQL 18" src="https://img.shields.io/badge/PostgreSQL-18-4169E1?style=flat-square&logo=postgresql&logoColor=white">
  <img alt="Apache Kafka 4.1" src="https://img.shields.io/badge/Apache_Kafka-4.1_KRaft-231F20?style=flat-square&logo=apachekafka&logoColor=white">
  <img alt="Schema Registry" src="https://img.shields.io/badge/Confluent_Registry-8.1-0073E6?style=flat-square&logo=apachekafka&logoColor=white">
  <img alt="Grafana LGTM" src="https://img.shields.io/badge/Grafana_LGTM-OTLP-F46800?style=flat-square&logo=grafana&logoColor=white">
</p>

<p align="center">
  📍 <a href="../README.md">Waitless</a> / <strong>infra</strong> · Step 6 of 8<br>
  <a href="../apps/api/README.md">api</a> · <a href="../apps/web/README.md">web</a> · <a href="../contracts/README.md">contracts</a> · <a href="../design/README.md">design</a> · <a href="../build-logic/README.md">build-logic</a> · <strong>infra</strong> · <a href="../scripts/README.md">scripts</a> · <a href="../docs/README.md">docs</a>
</p>

---

## Table of Contents

- [Why this folder exists](#why-this-folder-exists)
- [Local topology and ports](#local-topology-and-ports)
- [Code highlights from compose.yaml](#code-highlights-from-composeyaml)
- [Services and cloud mirror](#services-and-cloud-mirror)
- [Usage and Testcontainers isolation](#usage-and-testcontainers-isolation)

## Why this folder exists

If local development needs mock brokers or in-memory H2 databases, concurrency bugs (`SKIP LOCKED`),
Avro compatibility failures, and Flyway PostgreSQL edge cases hide until production.

[`compose.yaml`](compose.yaml) runs the **exact same stateful engines** as production (PostgreSQL 18,
Apache Kafka 4 without ZooKeeper, Schema Registry, plus Mailpit for local email capture and optional
Grafana LGTM for OpenTelemetry traces), all locally inside Docker or OrbStack.

> [!NOTE]
> Automated tests (`./gradlew :apps:api:test`) never read `infra/compose.yaml`. Testcontainers
> launches isolated ephemeral PostgreSQL and Kafka containers on dynamic ports so tests never
> pollute your local dev database.

## Local topology and ports

```mermaid
flowchart LR
  API["apps/api (:8080)"] -->|SQL 5432| PG[("postgres:18-alpine<br/>5432")]
  API -->|Avro events 9092| K{{"apache/kafka:4.1.1<br/>9092 · internal 29092"}}
  API -->|Schema check 8081| SR["cp-schema-registry:8.1.1<br/>8081"]
  SR <-->|29092| K
  API -->|SMTP 1025| MP["axllent/mailpit<br/>UI :8025 · SMTP :1025"]
  API -.->|OTLP 4317/4318| LGTM["grafana/otel-lgtm<br/>Grafana UI :3001"]
```

## Code highlights from compose.yaml

Excerpt from [`compose.yaml`](compose.yaml) showing Kafka running in single-node KRaft mode alongside
Confluent Schema Registry:

```yaml
services:
  kafka:
    image: apache/kafka:4.1.1
    ports: ["9092:9092"]
    environment:
      KAFKA_NODE_ID: 1
      KAFKA_PROCESS_ROLES: broker,controller
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092,INTERNAL://kafka:29092

  schema-registry:
    image: confluentinc/cp-schema-registry:8.1.1
    depends_on: [kafka]
    ports: ["8081:8081"]
    environment:
      SCHEMA_REGISTRY_KAFKASTORE_BOOTSTRAP_SERVERS: kafka:29092
```

## Services and cloud mirror

| Service | Local image | Port(s) | Cloud equivalent ($0 tier) |
|---|---|---|---|
| `postgres` | `postgres:18-alpine` | `5432` | Aiven PostgreSQL Free (TLS + `core` & `notifications` schemas) |
| `kafka` | `apache/kafka:4.1.1` | `9092`, `29092` | Aiven Kafka Free (TLS + SASL/SCRAM-SHA-256, max 5 topics) |
| `schema-registry` | `confluentinc/cp-schema-registry:8.1.1` | `8081` | Aiven Karapace Schema Registry |
| `mailpit` | `axllent/mailpit:v1.27` | `8025` (UI), `1025` (SMTP) | Resend HTTP API |
| `lgtm` | `grafana/otel-lgtm:0.11.0` | `3001` (UI), `4317` / `4318` | Local only: traces, metrics and logs of one run |

## Usage and Testcontainers isolation

<details>
<summary>🐳 Compose commands and volume management</summary>

```bash
# Start the four core services needed for API + web + E2E
./scripts/up.sh

# Or start Grafana LGTM telemetry alongside them
docker compose -f infra/compose.yaml up -d lgtm

# Run the API with the OpenTelemetry agent, then open http://localhost:3001 > Explore > Tempo
./gradlew :apps:api:bootRun -Ptracing

# Pause everything while keeping your Postgres data volume
./scripts/sleep.sh

# Wipe volumes and start from a clean slate
docker compose -f infra/compose.yaml down -v
```

</details>

---

<table width="100%">
  <tr>
    <td align="left" width="33%"><a href="../build-logic/README.md">← Previous: build-logic</a></td>
    <td align="center" width="34%"><a href="../README.md">⌂ Repository Home</a> · <a href="#top">↑ Back to top</a></td>
    <td align="right" width="33%"><a href="../scripts/README.md">Next: scripts →</a></td>
  </tr>
</table>
