import React from 'react';
import TeamCard from './TeamCard.jsx';

/**
 * Lista de times em espera (waiting) na rodada ativa.
 */
export default function WaitingTeamsSortableList({
  teams,
  allPlayers,
  teamLabelById,
  playerFilaNumberById,
  waitingQueueIndexByTeamId,
  onEditTeam,
}) {
  if (teams.length === 0) {
    return <p className="empty-message">Nenhum time aguardando nesta rodada.</p>;
  }

  return (
    <div className="teams-grid">
      {teams.map((team) => (
        <TeamCard
          key={team.id}
          team={team}
          allPlayers={allPlayers}
          playerFilaNumberById={playerFilaNumberById}
          label={teamLabelById[team.id] || 'Time'}
          waitingQueueIndex={waitingQueueIndexByTeamId[team.id]}
          onEditTeam={onEditTeam}
        />
      ))}
    </div>
  );
}
