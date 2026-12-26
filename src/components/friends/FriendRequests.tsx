import type { PublicProfile } from '@/platform/social/types';
import { socialService } from '@/platform/social/useSocial';
import { Avatar } from '../Avatar';
import { useSocialAction } from './useSocialAction';

interface PersonAction {
  label: string;
  /** Va delante del nombre para lectores de pantalla: "Aceptar a". */
  verb: string;
  primary?: boolean;
  run: (id: string) => Promise<void>;
}

/** Lista de personas con botones. La comparten solicitudes, enviadas y bloqueadas. */
function PersonList({ people, note, actions }: { people: PublicProfile[]; note: string; actions: PersonAction[] }) {
  const { busy, error, run } = useSocialAction();
  return (
    <>
      <ul className="people">
        {people.map(({ id, name, avatar }) => (
          <li key={id}>
            <Avatar id={avatar} size={44} />
            <span className="people__text"><strong>{name}</strong><small>{note}</small></span>
            {actions.map((action) => (
              <button key={action.label} type="button" className={`button button--small ${action.primary ? 'button--primary' : 'button--ghost'}`} disabled={busy} aria-label={`${action.verb} ${name}`} onClick={() => void run(() => action.run(id))}>
                {action.label}
              </button>
            ))}
          </li>
        ))}
      </ul>
      {error && <p className="form-error" role="alert">{error}</p>}
    </>
  );
}

export function FriendRequests({ requests }: { requests: PublicProfile[] }) {
  if (requests.length === 0) return <p className="muted">No hay ninguna pendiente.</p>;
  return (
    <PersonList people={requests} note="Te ha enviado una solicitud" actions={[
      { label: 'Aceptar', verb: 'Aceptar a', primary: true, run: socialService.acceptRequest },
      { label: 'Rechazar', verb: 'Rechazar a', run: socialService.rejectRequest },
      ...(socialService.mode === 'live' ? [{ label: 'Bloquear', verb: 'Bloquear a', run: socialService.block }] : []),
    ]} />
  );
}

export const SentRequests = ({ sent }: { sent: PublicProfile[] }) => (
  <PersonList people={sent} note="Aún no ha respondido" actions={[{ label: 'Cancelar', verb: 'Cancelar solicitud a', run: socialService.cancelRequest }]} />
);

export const BlockedPeople = ({ blocked }: { blocked: PublicProfile[] }) => (
  <PersonList people={blocked} note="No puede enviarte solicitudes" actions={[{ label: 'Desbloquear', verb: 'Desbloquear a', run: socialService.unblock }]} />
);
