import { describe, it, expect } from 'vitest';
import { matchPhase } from '../src/domain/matchPhase.js';

const NOW = Date.parse('2026-12-17T22:00:00Z');
const scheduled = (overrides = {}) => ({
  id: 'm1',
  roundId: 'r1',
  status: 'scheduled',
  countdownEndsAt: null,
  ...overrides,
});

describe('matchPhase', () => {
  it('is setup without matches', () => {
    expect(matchPhase([], 'r1', NOW)).toBe('setup');
  });

  it('is setup with a scheduled match and no timer', () => {
    expect(matchPhase([scheduled()], 'r1', NOW)).toBe('setup');
  });

  it('is setup when the timer ran out', () => {
    const ended = new Date(NOW - 1000).toISOString();
    expect(matchPhase([scheduled({ countdownEndsAt: ended })], 'r1', NOW)).toBe('setup');
  });

  it('is setup when the timer ends exactly now', () => {
    expect(
      matchPhase([scheduled({ countdownEndsAt: new Date(NOW).toISOString() })], 'r1', NOW)
    ).toBe('setup');
  });

  it('is live while the timer of a scheduled match is running', () => {
    const ends = new Date(NOW + 5 * 60 * 1000).toISOString();
    expect(matchPhase([scheduled({ countdownEndsAt: ends })], 'r1', NOW)).toBe('live');
  });

  it('ignores running timers of another round or a finalized match', () => {
    const ends = new Date(NOW + 60000).toISOString();
    expect(
      matchPhase(
        [
          scheduled({ roundId: 'r2', countdownEndsAt: ends }),
          scheduled({ id: 'm2', status: 'finalized', countdownEndsAt: ends }),
        ],
        'r1',
        NOW
      )
    ).toBe('setup');
  });

  it('is setup without an active round', () => {
    const ends = new Date(NOW + 60000).toISOString();
    expect(matchPhase([scheduled({ countdownEndsAt: ends })], null, NOW)).toBe('setup');
  });
});
