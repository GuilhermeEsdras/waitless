-- Two changes committed milliseconds apart are sent to Kafka in parallel and can arrive swapped, so
-- remembering only the last sequence per queue skipped the late one, and its "you're up" with it.
-- Remembering each applied event skips real repeats only. Rows are purged after 24 hours.
create table notifications.applied_event (
    queue_id   uuid        not null,
    sequence   bigint      not null,
    applied_at timestamptz not null default now(),
    primary key (queue_id, sequence)
);

create index applied_event_applied_at_idx on notifications.applied_event (applied_at);

-- notifications.queue_cursor is no longer read. It stays for one release, because the previous version
-- still writes to it while a deploy switches over.
