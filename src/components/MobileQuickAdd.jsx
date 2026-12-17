import React, { useRef, useState } from 'react';

/**
 * Barra fixa de entrada rápida (só abaixo de 1024px): mesmo `onAddPlayer` do formulário de Controles.
 */
export default function MobileQuickAdd({ onAddPlayer, disabled = false }) {
  const [name, setName] = useState('');
  const [goalkeeperOnly, setGoalkeeperOnly] = useState(false);
  const inputRef = useRef(null);

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = name.trim();
    inputRef.current?.focus();
    if (!trimmed || disabled) return;
    onAddPlayer(trimmed, { goalkeeperOnly });
    setName('');
    setGoalkeeperOnly(false);
  };

  return (
    <form
      className="mobile-quick-add"
      data-testid="mobile-quick-add"
      aria-label="Adicionar jogador rápido"
      onSubmit={handleSubmit}
    >
      <label className="visually-hidden" htmlFor="mobile-add-input">
        Nome do jogador
      </label>
      <input
        id="mobile-add-input"
        ref={inputRef}
        type="text"
        className="input-text"
        placeholder="Nome do jogador..."
        autoComplete="off"
        enterKeyHint="done"
        value={name}
        onChange={(event) => setName(event.target.value)}
        data-testid="mobile-add-input"
      />
      <button
        type="button"
        className={`btn mobile-gk-toggle${goalkeeperOnly ? ' is-pressed' : ''}`}
        aria-pressed={goalkeeperOnly}
        title="Só goleiro"
        onClick={() => setGoalkeeperOnly((value) => !value)}
        data-testid="mobile-gk-toggle"
      >
        Gol
      </button>
      <button
        type="submit"
        className="btn btn-primary"
        disabled={disabled}
        data-testid="mobile-add-submit"
      >
        Adicionar
      </button>
    </form>
  );
}
