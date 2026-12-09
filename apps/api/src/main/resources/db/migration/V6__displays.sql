-- TV boards. A TV asks for a pairing and shows its short code; staff type the code in the console
-- to bind that TV to one queue. The TV keeps a secret token that only ever reads that queue.

create table display (
    id                 uuid primary key,
    -- The TV's secret is never stored, only its SHA-256 hash.
    token_hash         bytea       not null unique,
    -- Shown on screen while waiting to be paired; cleared once paired.
    pairing_code       text unique check (pairing_code ~ '^[A-Z2-9]{6}$'),
    pairing_expires_at timestamptz,
    queue_id           uuid references queue (id) on delete cascade,
    created_at         timestamptz not null default now(),
    paired_at          timestamptz,
    last_seen_at       timestamptz,
    check ((queue_id is null) = (pairing_code is not null))
);

create index display_queue_idx on display (queue_id) where queue_id is not null;
create index display_pairing_expiry_idx on display (pairing_expires_at) where queue_id is null;
