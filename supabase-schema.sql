-- FINTECH INSIGHT V2
create extension if not exists pgcrypto;

create table if not exists public.import_batches (
  id uuid primary key default gen_random_uuid(),
  batch_label text,
  source_text text not null default '',
  parsed_data jsonb not null default '{}'::jsonb,
  record_count integer not null default 0,
  total_principal_rupiah bigint not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.loan_records (
  id uuid primary key default gen_random_uuid(),
  borrower_name text not null,
  principal_rupiah bigint not null check (principal_rupiah > 0),
  loan_date date,
  due_date date,
  status text not null default 'active' check (status in ('active','paid','galbay')),
  interest_rupiah bigint not null default 0 check (interest_rupiah >= 0),
  notes text,
  source text not null default 'web',
  import_batch_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  id text primary key,
  target_amount bigint not null default 400000000,
  initial_capital bigint not null default 2825000,
  loan_per_person bigint not null default 200000,
  back_per_person bigint not null default 300000,
  start_date date not null default '2026-12-04',
  cycles integer not null default 14,
  deduction_one_date date not null default '2026-12-06',
  deduction_one_amount bigint not null default 500000,
  deduction_two_date date not null default '2026-12-10',
  deduction_two_amount bigint not null default 3500000,
  extra_label text not null default 'PNC',
  extra_pnc_date date not null default '2026-12-02',
  extra_back_date date not null default '2026-12-04',
  updated_at timestamptz not null default now()
);

insert into public.app_settings (id) values ('main') on conflict (id) do nothing;

alter table public.loan_records enable row level security;
alter table public.import_batches enable row level security;
alter table public.app_settings enable row level security;
-- No public policies: all database access is routed through protected Vercel API endpoints.

-- Safe migration for V2 database already deployed.
alter table public.app_settings add column if not exists extra_label text not null default 'PNC';
alter table public.app_settings add column if not exists extra_pnc_date date not null default '2026-12-02';
alter table public.app_settings add column if not exists extra_back_date date not null default '2026-12-04';
