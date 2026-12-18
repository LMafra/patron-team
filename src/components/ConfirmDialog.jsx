import React from 'react';
import ModalFrame from './ModalFrame.jsx';

/**
 * Diálogo de confirmação acessível (substitui window.confirm onde o nativo é bloqueado).
 * `destructive`: foco inicial em Cancelar, Enter não confirma e o botão de confirmar fica vermelho.
 */
export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  destructive = false,
  onConfirm,
  onCancel,
}) {
  return (
    <ModalFrame
      onClose={onCancel}
      closeOnBackdrop={false}
      role="alertdialog"
      labelledBy="confirm-dialog-title"
      describedBy="confirm-dialog-message"
      destructive={destructive}
    >
      <div
        className="modal-content confirm-dialog"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="confirm-dialog-title">{title}</h3>
        <p id="confirm-dialog-message" className="modal-sub">
          {message}
        </p>
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={onCancel}
            data-autofocus={destructive ? '' : undefined}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={destructive ? 'btn btn-danger-solid' : 'btn btn-primary'}
            onClick={onConfirm}
            data-destructive-action={destructive ? '' : undefined}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}
