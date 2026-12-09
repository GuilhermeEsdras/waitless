-- identity: business accounts, sign-in links and server-side sessions.

create table account (
    id         uuid primary key,
    -- Stored lowercased, so one person is one account whatever the casing they type.
    email      text        not null unique check (email = lower(email)),
    name       text,
    created_at timestamptz not null default now()
);

-- A sign-in link is a 256-bit secret sent by email. Only its SHA-256 hash is stored, it works once
-- and it expires after 15 minutes.
create table sign_in_token (
    token_hash bytea primary key,
    email      text        not null,
    expires_at timestamptz not null
);

create index sign_in_token_email_idx on sign_in_token (email);

-- Spring Session JDBC, unchanged from spring-session-jdbc's schema-postgresql.sql.
create table spring_session (
    primary_id            char(36)     not null,
    session_id            char(36)     not null,
    creation_time         bigint       not null,
    last_access_time      bigint       not null,
    max_inactive_interval int          not null,
    expiry_time           bigint       not null,
    principal_name        varchar(100),
    constraint spring_session_pk primary key (primary_id)
);

create unique index spring_session_ix1 on spring_session (session_id);
create index spring_session_ix2 on spring_session (expiry_time);
create index spring_session_ix3 on spring_session (principal_name);

create table spring_session_attributes (
    session_primary_id char(36)     not null,
    attribute_name     varchar(200) not null,
    attribute_bytes    bytea        not null,
    constraint spring_session_attributes_pk primary key (session_primary_id, attribute_name),
    constraint spring_session_attributes_fk foreign key (session_primary_id) references spring_session (primary_id) on delete cascade
);
