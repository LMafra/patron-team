import React, { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import ConfirmDialog from './ConfirmDialog.jsx';

const IMPORT_CONFIRM_MESSAGE =
  'Apagar todos os dados locais (fila, times, partidas)? Não afeta a nuvem. Exporte antes se precisar do backup.';
const CLEAR_NIGHT_CONFIRM_MESSAGE =
  'Isso apaga a fila, os times formados e os resultados desta rodada salvos apenas neste navegador. Se você não enviou um backup para a nuvem, esses dados serão perdidos.';

function readJsonFile(event, onJson) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (loaded) => {
    let json;
    try {
      json = JSON.parse(loaded.target.result);
    } catch {
      toast.error('Erro ao ler arquivo JSON. Verifique o formato.');
      return;
    }
    onJson(json);
  };
  reader.readAsText(file);
  event.target.value = '';
}

/**
 * Nuvem / Restore (área `cloud` do grid): backup em destaque, extras da rodada no details.
 */
export default function CloudPanel({
  onExport,
  onImport,
  onExportPlayers,
  onImportPlayers,
  onRegisterPelada,
  loginOpen = false,
  loginError = '',
  cloudEmail = null,
  onCloudSignIn,
  onCloudSignOut,
  onClearLocalCache,
}) {
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [showClearCacheConfirm, setShowClearCacheConfirm] = useState(false);
  const [pendingImport, setPendingImport] = useState(null);
  const fileInputRef = useRef(null);
  const rosterInputRef = useRef(null);

  return (
    <section className="panel area-cloud cloud-panel" data-testid="cloud-panel" aria-labelledby="cloud-heading">
      <h2 id="cloud-heading">Nuvem / Restore</h2>
      {cloudEmail ? (
        <p className="cloud-account">
          <span data-testid="cloud-account-email">{cloudEmail}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={onCloudSignOut}>
            Sair
          </button>
        </p>
      ) : null}
      <div className="backup-buttons">
        <button
          type="button"
          onClick={onExport}
          className="btn btn-outline"
          data-testid="export-data-button"
        >
          Enviar backup
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="btn btn-outline"
          data-testid="import-data-button"
        >
          Importar backup
        </button>
      </div>
      <details className="cloud-more" data-testid="cloud-more">
        <summary>Mais opções da rodada</summary>
        <div className="backup-buttons">
          <button
            type="button"
            onClick={onExportPlayers}
            className="btn btn-ghost"
            data-testid="export-players-button"
          >
            Baixar jogadores
          </button>
          <button
            type="button"
            onClick={() => rosterInputRef.current?.click()}
            className="btn btn-ghost"
            data-testid="import-players-button"
          >
            Enviar jogadores
          </button>
          <button
            type="button"
            onClick={onRegisterPelada}
            className="btn btn-ghost"
            data-testid="register-pelada-button"
          >
            Presença de hoje
          </button>
        </div>
      </details>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        style={{ display: 'none' }}
        onChange={(event) => readJsonFile(event, setPendingImport)}
      />
      <input
        ref={rosterInputRef}
        type="file"
        accept=".json,application/json"
        style={{ display: 'none' }}
        onChange={(event) => readJsonFile(event, (json) => onImportPlayers?.(json))}
      />
      <hr className="cloud-divider" />
      <button
        type="button"
        onClick={() => setShowClearCacheConfirm(true)}
        className="btn btn-ghost btn-ghost-danger"
        data-testid="clear-local-cache-button"
      >
        Limpar cache local
      </button>
      <p className="info-message subtle">
        Remove dados do navegador (IndexedDB). Não apaga o backup enviado para a nuvem.
      </p>
      {loginOpen && !cloudEmail ? (
        <form
          className="cloud-login"
          onSubmit={(event) => {
            event.preventDefault();
            onCloudSignIn?.(loginUser, loginPass);
          }}
        >
          <label className="field-label" htmlFor="login-user">
            E-mail
          </label>
          <input
            id="login-user"
            type="email"
            autoComplete="username"
            className="input-text"
            value={loginUser}
            onChange={(event) => setLoginUser(event.target.value)}
          />
          <label className="field-label" htmlFor="login-pass">
            Senha
          </label>
          <input
            id="login-pass"
            type="password"
            autoComplete="current-password"
            className="input-text"
            value={loginPass}
            onChange={(event) => setLoginPass(event.target.value)}
          />
          {loginError ? (
            <p className="login-error" role="alert">
              {loginError}
            </p>
          ) : null}
          <button type="submit" className="btn btn-primary">
            Entrar
          </button>
        </form>
      ) : null}
      {pendingImport && (
        <ConfirmDialog
          title="Importar backup"
          message={IMPORT_CONFIRM_MESSAGE}
          confirmLabel="Apagar dados locais"
          cancelLabel="Cancelar"
          destructive
          onCancel={() => setPendingImport(null)}
          onConfirm={() => {
            const json = pendingImport;
            setPendingImport(null);
            onImport(json);
          }}
        />
      )}
      {showClearCacheConfirm && (
        <ConfirmDialog
          title="Limpar noite local?"
          message={CLEAR_NIGHT_CONFIRM_MESSAGE}
          confirmLabel="Limpar noite local"
          cancelLabel="Cancelar"
          destructive
          onCancel={() => setShowClearCacheConfirm(false)}
          onConfirm={() => {
            setShowClearCacheConfirm(false);
            onClearLocalCache?.();
          }}
        />
      )}
    </section>
  );
}
