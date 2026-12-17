import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || '';

let client;

export function cloudConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_KEY);
}

function database() {
  if (!cloudConfigured()) return null;
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      db: { retry: false, timeout: 8000 },
    });
  }
  return client;
}

function raise(error) {
  if (error) throw new Error(error.message);
}

export function toRemotePlayer(player) {
  return {
    id: player.id,
    name: player.name,
    goalkeeper_only: Boolean(player.goalkeeperOnly),
    prefer_goalkeeper: Boolean(player.preferGoalkeeper || player.goalkeeperOnly),
    joined_at: player.joinedAt,
  };
}

export function fromRemotePlayer(row) {
  return {
    id: row.id,
    name: row.name,
    goalkeeperOnly: Boolean(row.goalkeeper_only),
    preferGoalkeeper: Boolean(row.prefer_goalkeeper),
    joinedAt: row.joined_at,
  };
}

export function attendanceRole(player) {
  return player.goalkeeperOnly || player.preferGoalkeeper ? 'goalkeeper' : 'line';
}

export function planRosterMerge(localPlayers, remotePlayers) {
  const localIds = new Set((localPlayers || []).map((player) => player.id));
  const toInsertLocal = (remotePlayers || []).filter((player) => player?.id && !localIds.has(player.id));
  return { toInsertLocal, toUpsertRemote: localPlayers || [] };
}

export async function pullPlayers() {
  const supabase = database();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('players')
    .select('id,name,goalkeeper_only,prefer_goalkeeper,joined_at');
  raise(error);
  return data || [];
}

export async function pushPlayer(player) {
  if (!player) return { skipped: true };
  return pushPlayers([player]);
}

export async function pushPlayers(players) {
  const supabase = database();
  if (!supabase) return { skipped: true };
  const rows = (players || []).filter((player) => player?.id && player?.name).map(toRemotePlayer);
  if (rows.length === 0) return { skipped: false };
  const { error } = await supabase.from('players').upsert(rows);
  raise(error);
  return { skipped: false };
}

export async function deleteRemotePlayer(playerId) {
  const supabase = database();
  if (!supabase || !playerId) return { skipped: true };
  const { error } = await supabase.from('players').delete().eq('id', playerId);
  raise(error);
  return { skipped: false };
}

export async function registerPelada(players, playedOn = new Date().toISOString().slice(0, 10)) {
  const supabase = database();
  if (!supabase) throw new Error('Nuvem desligada.');
  await pushPlayers(players);
  const { data: pelada, error: peladaError } = await supabase
    .from('peladas')
    .upsert({ played_on: playedOn }, { onConflict: 'played_on' })
    .select('id')
    .single();
  raise(peladaError);
  const { error: deleteError } = await supabase.from('pelada_players').delete().eq('pelada_id', pelada.id);
  raise(deleteError);
  const present = players || [];
  if (present.length === 0) return pelada;
  const rows = present.map((player) => ({
    pelada_id: pelada.id,
    player_id: player.id,
    role: attendanceRole(player),
  }));
  const { error: insertError } = await supabase.from('pelada_players').insert(rows);
  raise(insertError);
  return pelada;
}

export async function syncRosterOnOpen({ getLocalPlayers, insertMissing }) {
  if (!cloudConfigured()) return { status: 'off' };
  const remote = await pullPlayers();
  const local = await getLocalPlayers();
  const { toInsertLocal } = planRosterMerge(local, remote);
  for (const row of toInsertLocal) {
    const player = fromRemotePlayer(row);
    if (!player.id || !player.name) continue;
    await insertMissing(player);
  }
  const merged = await getLocalPlayers();
  await pushPlayers(merged);
  return { status: 'ok', inserted: toInsertLocal.length };
}
