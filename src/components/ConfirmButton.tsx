import { useId, useRef } from 'react';
import type { ReactNode } from 'react';

interface Props {
  label: string;
  ariaLabel?: string;
  className?: string;
  title: string;
  children: ReactNode;
  confirm: string;
  cancel?: string;
  onConfirm: () => void;
}

/** Botón que pide confirmación antes de algo difícil de deshacer. */
export function ConfirmButton({ label, ariaLabel, className = 'button button--ghost', title, children, confirm, cancel = 'Cancelar', onConfirm }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const close = () => dialog.current?.close();
  return (
    <>
      <button type="button" className={className} aria-label={ariaLabel} onClick={() => dialog.current?.showModal()}>{label}</button>
      <dialog ref={dialog} className="dialog" aria-labelledby={titleId}>
        <h2 id={titleId}>{title}</h2>
        <p>{children}</p>
        <div>
          <button type="button" className="button" onClick={close}>{cancel}</button>
          <button type="button" className="button button--primary" onClick={() => { close(); onConfirm(); }}>{confirm}</button>
        </div>
      </dialog>
    </>
  );
}
