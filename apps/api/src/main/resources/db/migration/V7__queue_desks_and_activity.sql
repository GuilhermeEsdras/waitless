-- Pre-registered desks/counters per queue, plus indexes for recent activity and data retention.

create table queue_desk (
    queue_id uuid not null references queue (id) on delete cascade,
    position int  not null,
    name     text not null,
    primary key (queue_id, position),
    unique (queue_id, name)
);

create index ticket_recent_org_idx on ticket (organization_id, closed_at desc) where closed_at is not null;
create index ticket_recent_queue_idx on ticket (queue_id, service_date, closed_at desc) where closed_at is not null;
create index ticket_retention_idx on ticket (closed_at) where first_name is not null and closed_at is not null;
