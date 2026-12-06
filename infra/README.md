# infra

Everything Waitless needs to run on one machine, for local development and tests only.

```text
infra
└── compose.yaml        PostgreSQL, Kafka (KRaft), Schema Registry, Mailpit, Grafana LGTM
```

| Service | Image | Port | Used for |
|---|---|---|---|
| `postgres` | `postgres:18-alpine` | 5432 | Queues, tickets, idempotency keys, outbox |
| `kafka` | `apache/kafka` 4.1 (KRaft, no ZooKeeper) | 9092 | Queue events |
| `schema-registry` | `confluentinc/cp-schema-registry` | 8081 | Avro schemas and compatibility checks |
| `mailpit` | `axllent/mailpit` | 8025 (UI), 1025 (SMTP) | Catches sign-in e-mails (phase 3) |
| `lgtm` | `grafana/otel-lgtm` | 3001 (Grafana), 4317/4318 (OTLP) | Traces, metrics and logs |

```bash
scripts/up.sh                                            # the three services the API needs
docker compose -f infra/compose.yaml up -d mailpit lgtm  # optional extras
scripts/sleep.sh                                         # stop, keeping data
```

Tests do not use this file: Testcontainers starts its own PostgreSQL and Kafka.
