import React, { useState, useRef } from 'react';
import { teamSizeFromInput } from '../domain/teamSize.js';
import ConfirmDialog from './ConfirmDialog.jsx';

/**
 * Controles: jogadores, formar todos os times possíveis (limite N), agendar próxima partida, manutenção.
 */
export default function Controls({
  onAddPlayer,
  onFormTeam,
  onScheduleNext,
  onRunMaintenance,
  activeRoundId,
  matchPhase = 'setup',
  formTeamsReady = false,
  hasScheduledMatch = false,
  teamSize,
  onTeamSizeChange,
}) {
  const [playerName, setPlayerName] = useState('');
  const [nameError, setNameError] = useState('');
  const [addAsGoalkeeperOnly, setAddAsGoalkeeperOnly] = useState(false);
  const playerNameInputRef = useRef(null);
  const [showMaintenanceConfirm, setShowMaintenanceConfirm] = useState(false);

  const handleAddPlayer = (e) => {
    e.preventDefault();
    const name = playerName.trim();
    if (!name) {
      setNameError('Informe o nome do jogador.');
      return;
    }
    onAddPlayer(name, { goalkeeperOnly: addAsGoalkeeperOnly });
    setPlayerName('');
    setNameError('');
    setAddAsGoalkeeperOnly(false);
    playerNameInputRef.current?.focus();
  };

  const canAct = Boolean(activeRoundId);

  return (
    <div className="panel area-controls controls-panel" data-testid="controls-panel">
      <div className="panel-heading">
        <h2>Controles</h2>
        <span className="panel-heading-status" data-testid="match-phase-label">
          {matchPhase === 'live' ? 'Partida em curso' : 'Montagem'}
        </span>
      </div>
      {!canAct && <p className="info-message">Carregando rodada…</p>}

      <section className="control-section controls-add-section">
        <h3>Adicionar jogador</h3>
        <label className="field-label" htmlFor="add-player-name">
          Nome
        </label>
        <form onSubmit={handleAddPlayer} className="add-player-form">
          <input
            id="add-player-name"
            type="text"
            data-testid="add-player-input"
            ref={playerNameInputRef}
            value={playerName}
            onChange={(e) => {
              setPlayerName(e.target.value);
              if (nameError) setNameError('');
            }}
            placeholder="Nome do jogador..."
            className="input-text"
            autoFocus
            aria-invalid={nameError ? 'true' : undefined}
            aria-describedby={nameError ? 'add-player-error' : undefined}
          />
          <button
            type="submit"
            className="btn btn-primary btn-add-player"
            disabled={!canAct}
            data-testid="add-player-submit"
          >
            Adicionar
          </button>
        </form>
        {nameError && (
          <p id="add-player-error" className="field-error" role="alert">
            {nameError}
          </p>
        )}
        <label className="modal-form-label modal-checkbox-row" htmlFor="add-player-gk-only">
          <input
            id="add-player-gk-only"
            type="checkbox"
            checked={addAsGoalkeeperOnly}
            onChange={(e) => setAddAsGoalkeeperOnly(e.target.checked)}
            disabled={!canAct}
          />
          Só goleiro (não entra na fila de linha nem na formação automática)
        </label>
      </section>

      <section className="control-section">
        <h3>Limite de jogadores por time</h3>
        <p className="info-message subtle">
          Use o mesmo número ao formar time e ao calcular a próxima partida automática.
        </p>
        <div className="form-row">
          <label htmlFor="teamSize">Jogadores por time:</label>
          <input
            id="teamSize"
            type="number"
            data-testid="team-size-input"
            min="1"
            max="20"
            value={teamSize}
            onChange={(e) => {
              const next = teamSizeFromInput(e.target.value);
              if (next == null) {
                e.target.value = String(teamSize);
                return;
              }
              onTeamSizeChange(next);
            }}
            className="input-number"
          />
          <button
            type="button"
            onClick={() => onFormTeam(teamSize)}
            className={`btn btn-form-teams ${
              matchPhase === 'setup' && formTeamsReady ? 'btn-success' : 'btn-outline'
            }`}
            disabled={!canAct}
            data-testid="form-team-button"
          >
            Formar todos os times possíveis
          </button>
        </div>
      </section>

      <section className="control-section">
        <h3>Próxima partida</h3>
        <p className="info-message subtle">
          Agenda os dois primeiros times em campo que não estão bloqueados.
        </p>
        <button
          type="button"
          className="btn btn-outline"
          disabled={!canAct || hasScheduledMatch}
          onClick={() => onScheduleNext()}
          data-testid="schedule-next-button"
        >
          Agendar próxima partida
        </button>
      </section>

      <section className="control-section">
        <h3>Manutenção</h3>
        <p className="info-message subtle">
          Limpa referências órfãs entre times, partidas e estatísticas.
        </p>
        <button
          type="button"
          className="btn btn-outline"
          disabled={!canAct}
          onClick={() => setShowMaintenanceConfirm(true)}
        >
          Limpar referências
        </button>
        {showMaintenanceConfirm && (
          <ConfirmDialog
            title="Manutenção"
            message="Executar manutenção de dados agora?"
            confirmLabel="Confirmar"
            cancelLabel="Cancelar"
            onCancel={() => setShowMaintenanceConfirm(false)}
            onConfirm={() => {
              setShowMaintenanceConfirm(false);
              onRunMaintenance();
            }}
          />
        )}
      </section>
    </div>
  );
}
