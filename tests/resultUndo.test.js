/**
 * Desfazer resultado: o snapshot de exportData() restaura a noite como estava antes do finalize.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  deleteDatabase,
  ensureDefaultActiveRound,
  getActiveRoundId,
  addPlayer,
  formTeam,
  scheduleMatch,
  finalizeMatch,
  exportData,
  getMatches,
  getPlayers,
  getTeams,
  listPlayerStatsForMatch,
  recordQuickGoal,
  restoreNightSnapshot,
} from '../src/api/indexeddb.js';

async function nightWithScheduledMatch(playerCount = 15) {
  await ensureDefaultActiveRound();
  const roundId = await getActiveRoundId();
  for (let i = 1; i <= playerCount; i += 1) {
    await addPlayer(`Jogador ${i}`);
    await new Promise((r) => setTimeout(r, 2));
  }
  const teamA = await formTeam(5, roundId);
  const teamB = await formTeam(5, roundId);
  const match = await scheduleMatch(roundId, teamA.id, teamB.id, { teamSize: 5 });
  return { roundId, teamA, teamB, match };
}

const byId = (rows) => [...rows].sort((a, b) => String(a.id).localeCompare(String(b.id)));

beforeEach(async () => {
  await deleteDatabase();
});

describe('desfazer resultado', () => {
  it('devolve a partida agendada, a fila e as stats', async () => {
    const { roundId, teamA, match } = await nightWithScheduledMatch();
    await recordQuickGoal(match.id, { teamId: teamA.id, scorerId: teamA.players[0] });

    const playersBefore = await getPlayers();
    const teamsBefore = await getTeams(roundId);
    const statsBefore = await listPlayerStatsForMatch(match.id);
    const snapshot = await exportData();

    await finalizeMatch(match.id, 'A_win', { teamSize: 5 });
    const afterFinalize = await getMatches(roundId);
    expect(afterFinalize.find((m) => m.id === match.id).status).toBe('finalized');

    await restoreNightSnapshot(snapshot);

    const matches = await getMatches(roundId);
    expect(matches).toHaveLength(1);
    expect(matches[0]).toMatchObject({ id: match.id, status: 'scheduled', result: null });
    expect((await getPlayers()).map((p) => [p.id, p.joinedAt, p.status])).toEqual(
      playersBefore.map((p) => [p.id, p.joinedAt, p.status])
    );
    expect(byId(await getTeams(roundId))).toEqual(byId(teamsBefore));
    expect(byId(await listPlayerStatsForMatch(match.id))).toEqual(byId(statsBefore));
    expect(await getActiveRoundId()).toBe(roundId);
  });

  it('desfaz também o empate', async () => {
    const { roundId, match } = await nightWithScheduledMatch(20);
    const snapshot = await exportData();

    await finalizeMatch(match.id, 'draw', { teamSize: 5 });
    await restoreNightSnapshot(snapshot);

    const matches = await getMatches(roundId);
    expect(matches.map((m) => [m.id, m.status])).toEqual([[match.id, 'scheduled']]);
  });

  it('recusa snapshot incompleto sem mexer na noite', async () => {
    const { roundId, match } = await nightWithScheduledMatch();
    await expect(restoreNightSnapshot({ players: [] })).rejects.toThrow('Snapshot');
    expect((await getMatches(roundId)).map((m) => m.id)).toEqual([match.id]);
  });
});
