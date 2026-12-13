-- The Philosopher's Legacy - Supabase PostgreSQL Schema
create table if not exists public.player_saves (
  id uuid primary key default gen_random_uuid(),
  profile_id text unique not null,
  current_chapter integer not null default 1,
  save_data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.coop_rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text unique not null,
  host_profile_id text not null,
  current_chapter integer not null default 1,
  puzzle_states jsonb not null default '{}'::jsonb,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.player_saves enable row level security;
alter table public.coop_rooms enable row level security;
