import { describe, it, expect } from 'vitest';
import { attendanceRows, playedOnDate, playerRows } from '../supabase/functions/_shared/peladaRecords.js';

describe('registros da pelada', () => {
  it('monta o elenco e a presença do dia', () => {
    const players = [
      { id: 'p1', name: 'Ana', preferGoalkeeper: true, joinedAt: '2026-01-01T00:00:00.000Z' },
      { id: '', name: 'Sem id' },
    ];
    expect(playerRows(players)).toEqual([
      {
        id: 'p1',
        name: 'Ana',
        goalkeeper_only: false,
        prefer_goalkeeper: true,
        joined_at: '2026-01-01T00:00:00.000Z',
      },
    ]);
    expect(attendanceRows('pelada-1', players)).toEqual([
      { pelada_id: 'pelada-1', player_id: 'p1', role: 'goalkeeper' },
    ]);
  });

  it('aceita só uma data AAAA-MM-DD', () => {
    expect(playedOnDate('2026-12-17')).toBe('2026-12-17');
    expect(playedOnDate('ontem')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
