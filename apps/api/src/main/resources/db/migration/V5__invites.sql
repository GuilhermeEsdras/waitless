-- Staff invites: an owner or manager invites someone by email; the link in that email works once.

create table invite (
    id              uuid primary key,
    organization_id uuid        not null references organization (id) on delete cascade,
    -- Stored lowercased, like account emails.
    email           text        not null check (email = lower(email)),
    role            text        not null check (role in ('OWNER', 'MANAGER', 'STAFF')),
    -- The link's 256-bit secret is never stored, only its SHA-256 hash.
    token_hash      bytea       not null unique,
    invited_by      uuid        references account (id) on delete set null,
    created_at      timestamptz not null default now(),
    expires_at      timestamptz not null,
    accepted_at     timestamptz,
    revoked_at      timestamptz
);

create index invite_organization_idx on invite (organization_id) where accepted_at is null and revoked_at is null;
