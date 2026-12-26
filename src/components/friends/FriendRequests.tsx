import type { FriendRequest } from '@/platform/social/types';
import { socialService } from '@/platform/social/useSocial';
import { Avatar } from '../Avatar';

export function FriendRequests({ requests }: { requests: FriendRequest[] }) {
  if (requests.length === 0) return <p className="muted">No queda ninguna pendiente.</p>;
  return (
    <ul className="people">
      {requests.map(({ id, from }) => (
        <li key={id}>
          <Avatar id={from.avatar} size={44} />
          <span className="people__text"><strong>{from.name}</strong><small>Te ha enviado una solicitud</small></span>
          <button type="button" className="button button--primary button--small" aria-label={`Aceptar a ${from.name}`} onClick={() => socialService.acceptRequest(id)}>Aceptar</button>
          <button type="button" className="button button--ghost button--small" aria-label={`Rechazar a ${from.name}`} onClick={() => socialService.rejectRequest(id)}>Rechazar</button>
        </li>
      ))}
    </ul>
  );
}
