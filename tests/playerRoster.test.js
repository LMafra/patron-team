import { describe, it, expect, beforeEach } from 'vitest';
import { deleteDatabase, getPlayers, addPlayer, ensurePlayerRecord, upsertRosterPlayer } from '../src/api/indexeddb.js';
import { parseRoster, serializeRoster } from '../src/domain/playerRosterFile.js';
import { planRosterMerge } from '../src/api/peladaSync.js';
import { attendanceRole } from '../supabase/functions/_shared/peladaRecords.js';

beforeEach(async () => {
  await deleteDatabase();
});

describe('arquivo de jogadores', () => {
  it('serializa e lê o elenco sem times nem stats', () => {
    const file = serializeRoster([
      {
        id: 'p1',
        name: 'Ana',
        goalkeeperOnly: false,
        preferGoalkeeper: true,
        joinedAt: '2026-01-01T00:00:00.000Z',
        goals: 4,
        status: 'available',
      },
    ]);
    expect(file.kind).toBe('patron-team-players');
    expect(file.players[0]).toEqual({
      id: 'p1',
      name: 'Ana',
      goalkeeperOnly: false,
      preferGoalkeeper: true,
      joinedAt: '2026-01-01T00:00:00.000Z',
    });
    expect(parseRoster(file)[0].name).toBe('Ana');
  });

  it('rejeita JSON de backup completo', () => {
    expect(() => parseRoster({ players: [], teams: [], matches: [] })).toThrow(/inválido/);
  });
});

describe('merge do elenco', () => {
  it('só insere localmente quem ainda não existe', () => {
    const plan = planRosterMerge(
      [{ id: 'a', name: 'Ana' }],
      [
        { id: 'a', name: 'Ana nuvem' },
        { id: 'b', name: 'Bia' },
      ]
    );
    expect(plan.toInsertLocal.map((player) => player.id)).toEqual(['b']);
    expect(plan.toUpsertRemote).toHaveLength(1);
  });

  it('marca goleiro quando o cadastro é só goleiro ou preferência', () => {
    expect(attendanceRole({ goalkeeperOnly: true })).toBe('goalkeeper');
    expect(attendanceRole({ preferGoalkeeper: true })).toBe('goalkeeper');
    expect(attendanceRole({})).toBe('line');
  });
});

describe('upsert local do elenco', () => {
  it('não sobrescreve um jogador que já está na fila', async () => {
    const created = await addPlayer('Ana');
    await ensurePlayerRecord({
      id: created.id,
      name: 'Outro nome',
      goalkeeperOnly: true,
      preferGoalkeeper: true,
      joinedAt: '2020-01-01T00:00:00.000Z',
    });
    const [player] = await getPlayers(false);
    expect(player.name).toBe('Ana');
    expect(player.goalkeeperOnly).toBe(false);
  });

  it('atualiza por id e insere quem falta', async () => {
    const created = await addPlayer('Ana');
    await upsertRosterPlayer({
      id: created.id,
      name: 'Ana Paula',
      goalkeeperOnly: false,
      preferGoalkeeper: false,
      joinedAt: created.joinedAt,
    });
    await upsertRosterPlayer({
      id: '11111111-1111-1111-1111-111111111111',
      name: 'Bia',
      goalkeeperOnly: true,
      preferGoalkeeper: true,
      joinedAt: '2026-02-01T00:00:00.000Z',
    });
    const players = await getPlayers(false);
    expect(players.map((player) => player.name).sort()).toEqual(['Ana Paula', 'Bia']);
    expect(players.find((player) => player.name === 'Bia').status).toBe('available');
    expect(players.find((player) => player.name === 'Ana Paula').goals).toBe(0);
  });
});
