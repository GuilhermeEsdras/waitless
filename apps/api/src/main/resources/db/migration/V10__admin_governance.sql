-- admin governance: account suspension and creation/action audit trail.
alter table core.account
    add column if not exists suspended_at timestamptz;

create table if not exists analytics.audit_log (
    id           bigserial primary key,
    event_type   text        not null,
    actor_email  text,
    source       text        not null,
    ip_masked    text,
    ip_hash      bytea,
    user_agent   text,
    origin       text,
    target_type  text,
    target_id    text,
    target_label text,
    details      text,
    created_at   timestamptz not null default now()
);

create index if not exists audit_log_created_idx on analytics.audit_log (created_at desc);
create index if not exists audit_log_event_idx on analytics.audit_log (event_type, created_at desc);
