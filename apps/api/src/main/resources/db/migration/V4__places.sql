-- places: who belongs to an organization, its locations, and queues attached to a location.

-- An account's role in one organization. An organization with no members is a guest one: it holds
-- a queue made at /new before anyone signed in, and can be claimed with that queue's staff key.
create table membership (
    organization_id uuid        not null references organization (id) on delete cascade,
    account_id      uuid        not null references account (id) on delete cascade,
    role            text        not null check (role in ('OWNER', 'MANAGER', 'STAFF')),
    created_at      timestamptz not null default now(),
    primary key (organization_id, account_id)
);

create index membership_account_idx on membership (account_id);

-- A place where people wait. Queues take its time zone (when the day starts) and its language
-- (the poster's words).
create table location (
    id              uuid primary key,
    organization_id uuid        not null references organization (id) on delete cascade,
    name            text        not null,
    time_zone       text        not null,
    language        text        not null check (language in ('en', 'pt-BR')),
    created_at      timestamptz not null default now()
);

create index location_organization_idx on location (organization_id);

-- Queues made at /new have no location until they are claimed. Queues made by a signed-in owner
-- have no staff key: their staff sign in. An archived queue answers as if it never existed.
alter table queue
    add column location_id uuid references location (id),
    add column archived_at timestamptz,
    alter column staff_key_hash drop not null;

create index queue_organization_idx on queue (organization_id) where archived_at is null;
