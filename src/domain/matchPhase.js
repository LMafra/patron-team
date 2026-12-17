/**
 * Fase da tela operacional: `live` só com cronômetro correndo numa partida agendada da rodada.
 * Partida agendada com o tempo parado (ou esgotado) continua em `setup`.
 */
export function matchPhase(matches, activeRoundId, now) {
  if (!activeRoundId) return 'setup';
  const running = (matches || []).some(
    (m) =>
      m.status === 'scheduled' &&
      m.roundId === activeRoundId &&
      m.countdownEndsAt &&
      new Date(m.countdownEndsAt).getTime() > now
  );
  return running ? 'live' : 'setup';
}
