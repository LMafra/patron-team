import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { authorizeSnapshotExport } from '../_shared/exportAllowList.js';
import { attendanceRows, playedOnDate, playerRows } from '../_shared/peladaRecords.js';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function bearerToken(header: string | null): string {
  if (!header) return '';
  const match = /^Bearer\s+(\S+)/i.exec(header.trim());
  return match?.[1] ?? '';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ ok: false, error: 'server misconfigured' }, 500);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ ok: false, error: 'invalid json body' }, 400);
  }

  const action = typeof body.action === 'string' ? body.action : '';
  if (!['pull', 'upsert', 'delete', 'register'].includes(action)) {
    return jsonResponse({ ok: false, error: 'invalid action' }, 400);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const token = bearerToken(req.headers.get('Authorization'));
  let user: { email?: string | null } | null = null;
  if (token) {
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (!userError && userData?.user) user = userData.user;
  }

  const decision = authorizeSnapshotExport(user, Deno.env.get('EXPORT_ALLOWED_EMAILS'));
  if (!decision.allowed) {
    return jsonResponse({ ok: false, error: decision.error }, decision.status);
  }

  if (action === 'pull') {
    const { data, error } = await supabase
      .from('players')
      .select('id,name,goalkeeper_only,prefer_goalkeeper,joined_at');
    if (error) return jsonResponse({ ok: false, error: error.message }, 500);
    return jsonResponse({
      ok: true,
      players: (data || []).map((row) => ({
        id: row.id,
        name: row.name,
        goalkeeperOnly: row.goalkeeper_only,
        preferGoalkeeper: row.prefer_goalkeeper,
        joinedAt: row.joined_at,
      })),
    });
  }

  if (action === 'delete') {
    const playerId = typeof body.playerId === 'string' ? body.playerId : '';
    if (!playerId) return jsonResponse({ ok: false, error: 'playerId required' }, 400);
    const { error } = await supabase.from('players').delete().eq('id', playerId);
    if (error) return jsonResponse({ ok: false, error: error.message }, 500);
    return jsonResponse({ ok: true });
  }

  const rows = playerRows(Array.isArray(body.players) ? body.players : []);
  if (action === 'upsert') {
    if (rows.length === 0) return jsonResponse({ ok: true, count: 0 });
    const { error } = await supabase.from('players').upsert(rows);
    if (error) return jsonResponse({ ok: false, error: error.message }, 500);
    return jsonResponse({ ok: true, count: rows.length });
  }

  const playedOn = playedOnDate(body.playedOn);
  if (rows.length > 0) {
    const { error: playerError } = await supabase.from('players').upsert(rows);
    if (playerError) return jsonResponse({ ok: false, error: playerError.message }, 500);
  }

  const { data: pelada, error: peladaError } = await supabase
    .from('peladas')
    .upsert({ played_on: playedOn }, { onConflict: 'played_on' })
    .select('id')
    .single();
  if (peladaError || !pelada) {
    return jsonResponse({ ok: false, error: peladaError?.message ?? 'pelada upsert failed' }, 500);
  }

  const { error: deleteError } = await supabase
    .from('pelada_players')
    .delete()
    .eq('pelada_id', pelada.id);
  if (deleteError) return jsonResponse({ ok: false, error: deleteError.message }, 500);

  const presence = attendanceRows(pelada.id, Array.isArray(body.players) ? body.players : []);
  if (presence.length > 0) {
    const { error: insertError } = await supabase.from('pelada_players').insert(presence);
    if (insertError) return jsonResponse({ ok: false, error: insertError.message }, 500);
  }

  return jsonResponse({ ok: true, peladaId: pelada.id, count: presence.length });
});
