# contracts

The single source of truth for everything that crosses a boundary. Code is generated from these
files; nobody hand-writes the classes.

```text
contracts
├── events
│   └── QueueEvent.avsc        Every change to a queue, one Avro record with a union payload
└── openapi
    └── waitless-api.yaml      The HTTP API, written from the code; the web generates its types from it
```

## waitless-api.yaml

The OpenAPI 3.1 document of the REST API, the one the API serves at `/v3/api-docs`.

- **Written from the code, checked in CI.** `OpenApiContractIT` boots the API on real PostgreSQL and
  Kafka and fails when the served document differs from this file. After changing the HTTP API:
  `./gradlew :apps:api:test --tests '*OpenApiContractIT' -Popenapi.update`, then commit the diff,
  which doubles as a review of the API change.
- **Exact types.** Every record component is required, and one marked with JSpecify's `@Nullable`
  is `string | null`, so the TypeScript types say exactly what the JSON holds. Statuses are enums.
- **Typed web client.** `pnpm --dir apps/web generate` turns it into `apps/web/lib/api-schema.ts`
  with openapi-typescript (before `dev`, `build` and `typecheck`; not committed).

## QueueEvent

Published on `waitless.queue.events.v1`, keyed by `queueId`, so all events of one queue land on
the same partition, in order.

| Field | Meaning |
|---|---|
| `eventId` | UUID; consumers deduplicate on it |
| `queueId`, `organizationId` | Who the event belongs to |
| `sequence` | Per-queue version, strictly increasing; a gap tells a client to reload the snapshot |
| `occurredAt` | When it happened (UTC millis) |
| `payload` | One of `QueueOpened`, `QueuePaused`, `QueueClosed`, `TicketIssued`, `TicketCalled`, `TicketRecalled`, `TicketServed`, `TicketMarkedNoShow`, `TicketCancelled` |

No personal data travels on Kafka: tickets are numbers, never names.

## Rules for changing a contract

- Add fields only with a default, so old consumers keep reading new events (backward compatible).
- Never rename or remove a field in place. A breaking change is a new record version and a new
  topic (`.v2`).
- The Schema Registry (Karapace in the cloud, Confluent locally) rejects an incompatible schema
  before it reaches the topic.
- `build-logic` turns every `*.avsc` into Java classes under `tech.esdras.waitless.contracts`.
