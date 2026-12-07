-- Owner-confirmed completion and private worker reviews.
-- Apply after 021-worker-profile-photos.sql.

create table if not exists worker_request_completions (
  id uuid primary key default gen_random_uuid(),
  help_request_id uuid not null references help_requests(id) on delete restrict,
  worker_id uuid not null references users(id) on delete restrict,
  completed_by uuid references users(id) on delete set null,
  completed_at timestamptz not null default now(),
  unique (help_request_id, worker_id),
  unique (id, help_request_id, worker_id)
);

create table if not exists worker_reviews (
  id uuid primary key default gen_random_uuid(),
  completion_id uuid not null unique,
  help_request_id uuid not null,
  worker_id uuid not null,
  owner_id uuid references users(id) on delete set null,
  rating smallint not null check (rating between 1 and 5),
  feedback text not null default '' check (length(feedback) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (completion_id, help_request_id, worker_id)
    references worker_request_completions(id, help_request_id, worker_id)
    on delete restrict
);

create index if not exists worker_reviews_worker_created_idx
  on worker_reviews (worker_id, created_at desc);

alter table worker_request_completions enable row level security;
alter table worker_reviews enable row level security;

comment on table worker_request_completions is
  'Owner-confirmed completed accepted shifts; one confirmation per worker and request.';
comment on table worker_reviews is
  'Private owner-authored reviews for confirmed completed shifts; visible only to the worker and owners.';
