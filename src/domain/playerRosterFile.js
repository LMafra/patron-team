export const ROSTER_FILE_KIND = 'patron-team-players';
export const ROSTER_FILE_VERSION = 1;

export function serializeRoster(players) {
  return {
    kind: ROSTER_FILE_KIND,
    version: ROSTER_FILE_VERSION,
    players: (players || []).map((player) => ({
      id: player.id,
      name: player.name,
      goalkeeperOnly: Boolean(player.goalkeeperOnly),
      preferGoalkeeper: Boolean(player.preferGoalkeeper || player.goalkeeperOnly),
      joinedAt: player.joinedAt,
    })),
  };
}

export function parseRoster(json) {
  if (!json || json.kind !== ROSTER_FILE_KIND || !Array.isArray(json.players)) {
    throw new Error('Arquivo de jogadores inválido.');
  }
  return json.players.map((player) => {
    const id = typeof player?.id === 'string' ? player.id.trim() : '';
    const name = typeof player?.name === 'string' ? player.name.trim() : '';
    if (!id || !name) {
      throw new Error('Jogador sem id ou nome.');
    }
    return {
      id,
      name,
      goalkeeperOnly: Boolean(player.goalkeeperOnly),
      preferGoalkeeper: Boolean(player.preferGoalkeeper || player.goalkeeperOnly),
      joinedAt: player.joinedAt || null,
    };
  });
}
