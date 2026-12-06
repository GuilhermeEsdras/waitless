-- core schema: organizations, queues and tickets. Every business table carries organization_id.

create table organization (
    id         uuid primary key,
    name       text        not null,
    created_at timestamptz not null default now()
);

create table queue (
    id              uuid primary key,
    organization_id uuid        not null references organization (id),
    name            text        not null,
    prefix          char(1)     not null check (prefix between 'A' and 'Z'),
    public_code     text        not null unique,
    staff_key_hash  bytea       not null,
    status          text        not null check (status in ('OPEN', 'PAUSED', 'CLOSED')),
    sequence        bigint      not null default 0,
    time_zone       text        not null,
    created_at      timestamptz not null default now()
);

create table service_day_counter (
    queue_id     uuid not null references queue (id),
    service_date date not null,
    last_number  int  not null,
    primary key (queue_id, service_date)
);

create table ticket (
    id              uuid primary key,
    organization_id uuid        not null references organization (id),
    queue_id        uuid        not null references queue (id),
    service_date    date        not null,
    number          int         not null,
    label           text        not null,
    token_hash      bytea       not null unique,
    first_name      text,
    status          text        not null check (status in ('WAITING', 'CALLED', 'SERVED', 'NO_SHOW', 'CANCELLED')),
    desk            text,
    issued_at       timestamptz not null,
    called_at       timestamptz,
    closed_at       timestamptz,
    -- The safety net under the atomic counter: a number can never be issued twice.
    unique (queue_id, service_date, number)
);

create index ticket_waiting_idx on ticket (queue_id, service_date, number) where status = 'WAITING';
create index ticket_label_idx on ticket (queue_id, service_date, label);

create table idempotency_key (
    scope      text        not null,
    key        text        not null,
    result_id  uuid,
    created_at timestamptz not null default now(),
    primary key (scope, key)
);
