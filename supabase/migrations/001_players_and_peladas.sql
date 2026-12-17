-- Elenco da pelada e uma presença por jogador por dia.
-- A fila, os times e as stats continuam no IndexedDB.

create table public.players (
  id uuid primary key,
  name text not null,
  goalkeeper_only boolean not null default false,
  prefer_goalkeeper boolean not null default false,
  joined_at timestamptz not null default now()
);

create table public.peladas (
  id uuid primary key default gen_random_uuid(),
  played_on date not null unique
);

create table public.pelada_players (
  id uuid primary key default gen_random_uuid(),
  pelada_id uuid not null references public.peladas (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  role text not null check (role in ('line', 'goalkeeper')),
  unique (pelada_id, player_id)
);

create index pelada_players_pelada_id_idx on public.pelada_players (pelada_id);
create index pelada_players_player_id_idx on public.pelada_players (player_id);

alter table public.players enable row level security;
alter table public.peladas enable row level security;
alter table public.pelada_players enable row level security;

create policy players_anon_all
  on public.players
  for all
  to anon
  using (true)
  with check (true);

create policy peladas_anon_all
  on public.peladas
  for all
  to anon
  using (true)
  with check (true);

create policy pelada_players_anon_all
  on public.pelada_players
  for all
  to anon
  using (true)
  with check (true);

grant select, insert, update, delete on public.players to anon;
grant select, insert, update, delete on public.peladas to anon;
grant select, insert, update, delete on public.pelada_players to anon;
