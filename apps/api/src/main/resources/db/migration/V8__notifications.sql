-- notifications schema: Web Push subscriptions and per-queue consumer cursor.

create schema if not exists notifications;

create table notifications.push_subscription (
    id                 uuid primary key,
    queue_id           uuid        not null,
    queue_code         text        not null,
    queue_name         text        not null,
    ticket_number      text        not null,
    ticket_token_hash  bytea       not null,
    ticket_token       text        not null,
    endpoint           text        not null,
    p256dh             text        not null,
    auth               text        not null,
    locale             text        not null default 'en',
    notified_near_at   timestamptz,
    notified_called_at timestamptz,
    created_at         timestamptz not null default now(),
    unique (ticket_token_hash, endpoint)
);

create index push_subscription_queue_ticket_idx
    on notifications.push_subscription (queue_id, ticket_number);

create index push_subscription_created_idx
    on notifications.push_subscription (created_at);

create table notifications.queue_cursor (
    queue_id      uuid primary key,
    last_sequence bigint      not null,
    updated_at    timestamptz not null default now()
);
