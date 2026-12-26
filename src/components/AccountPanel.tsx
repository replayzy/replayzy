import { account, useAccount } from '@/platform/account/account';
import { ConfirmButton } from './ConfirmButton';
import { useSocialAction } from './friends/useSocialAction';
import { SignIn } from './SignIn';

/** Entrar, salir y borrar la cuenta. */
export function AccountPanel() {
  const state = useAccount();
  const { busy, error, run } = useSocialAction();
  if (state.status !== 'signedIn') return <SignIn returnTo="/profile" />;
  return (
    <div className="empty">
      <p>Tu progreso se guarda en tu cuenta y te sigue a cualquier dispositivo.</p>
      <div className="settings">
        <button type="button" className="button" disabled={busy} onClick={() => void run(account.signOut)}>Cerrar sesión</button>
        <ConfirmButton label="Borrar mi cuenta" title="¿Borrar tu cuenta?" confirm="Borrar cuenta" cancel="Conservar" onConfirm={() => void run(account.deleteAccount)}>
          Se eliminarán del servidor tu cuenta, tus amistades y tu progreso guardado. Los récords de este navegador se quedan aquí. No se puede deshacer.
        </ConfirmButton>
      </div>
      <p>Al cerrar sesión, tu progreso se borra de este navegador, pero sigue en tu cuenta.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
