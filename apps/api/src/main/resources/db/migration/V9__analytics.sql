-- analytics schema: privacy-friendly page visits for superadmin overview.
create schema if not exists analytics;

create table analytics.page_visit (
    id           bigserial primary key,
    visit_date   date        not null default current_date,
    path         text        not null,
    visitor_hash bytea       not null,
    locale       text,
    created_at   timestamptz not null default now()
);

create index page_visit_date_idx on analytics.page_visit (visit_date);
create index page_visit_date_path_idx on analytics.page_visit (visit_date, path);
create index page_visit_date_visitor_idx on analytics.page_visit (visit_date, visitor_hash);
