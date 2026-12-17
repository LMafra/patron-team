-- Elenco vivo e uma presença por jogador por dia de pelada.
-- A fila, os times e as stats continuam no IndexedDB.
-- Escrita só pela função sync-pelada (service role). Sem policy pública.

create table if not exists public.players (
  id uuid primary key,
  name text not null,
  goalkeeper_only boolean not null default false,
  prefer_goalkeeper boolean not null default false,
  joined_at timestamptz not null default now()
);

create table if not exists public.peladas (
  id uuid primary key default gen_random_uuid(),
  played_on date not null unique
);

create table if not exists public.pelada_players (
  id uuid primary key default gen_random_uuid(),
  pelada_id uuid not null references public.peladas (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  role text not null check (role in ('line', 'goalkeeper')),
  unique (pelada_id, player_id)
);

create index if not exists pelada_players_pelada_id_idx on public.pelada_players (pelada_id);
create index if not exists pelada_players_player_id_idx on public.pelada_players (player_id);

alter table public.players enable row level security;
alter table public.peladas enable row level security;
alter table public.pelada_players enable row level security;
