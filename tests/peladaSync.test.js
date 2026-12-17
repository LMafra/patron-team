import { describe, it, expect, vi, beforeEach } from 'vitest';

const { invokeMock, isConfiguredMock } = vi.hoisted(() => ({
  invokeMock: vi.fn(),
  isConfiguredMock: vi.fn(() => true),
}));

vi.mock('../src/lib/supabaseClient.js', () => ({
  supabase: { functions: { invoke: invokeMock } },
  isSupabaseConfigured: isConfiguredMock,
}));

import { pushPlayers, registerPelada } from '../src/api/peladaSync.js';

describe('sync da pelada', () => {
  beforeEach(() => {
    invokeMock.mockReset();
    isConfiguredMock.mockReset();
    isConfiguredMock.mockReturnValue(true);
  });

  it('envia o elenco pela função sync-pelada', async () => {
    invokeMock.mockResolvedValue({ data: { ok: true, count: 1 }, error: null });
    await pushPlayers([{ id: 'p1', name: 'Ana', goalkeeperOnly: false }]);
    expect(invokeMock).toHaveBeenCalledWith('sync-pelada', {
      body: {
        action: 'upsert',
        players: [{ id: 'p1', name: 'Ana', goalkeeperOnly: false }],
      },
    });
  });

  it('registra a pelada do dia', async () => {
    invokeMock.mockResolvedValue({ data: { ok: true, count: 1 }, error: null });
    await registerPelada([{ id: 'p1', name: 'Ana' }], '2026-12-17');
    expect(invokeMock.mock.calls[0][1].body).toMatchObject({
      action: 'register',
      playedOn: '2026-12-17',
    });
  });

  it('mostra o erro da função', async () => {
    invokeMock.mockResolvedValue({ data: { ok: false, error: 'não autorizado' }, error: null });
    await expect(pushPlayers([{ id: 'p1', name: 'Ana' }])).rejects.toThrow('não autorizado');
  });
});
