import { Link } from 'react-router';
import type { Friend, Presence } from '@/platform/social/types';
import { socialService } from '@/platform/social/useSocial';
import { getGameById } from '@/platform/registry/registry';
import { Avatar } from '../Avatar';
import { ConfirmButton } from '../ConfirmButton';
import { useSocialAction } from './useSocialAction';

function seenText(lastSeen: number | null) {
  if (lastSeen === null) return 'Desconectado';
  const minutes = Math.max(1, Math.round((Date.now() - lastSeen) / 60_000));
  if (minutes < 60) return `Hace ${minutes} min`;
  if (minutes < 60 * 24) return `Hace ${Math.round(minutes / 60)} h`;
  const days = Math.round(minutes / 60 / 24);
  return days === 1 ? 'Hace 1 día' : `Hace ${days} días`;
}

function presenceText(presence: Presence) {
  if (presence.status === 'online') return 'En línea';
  if (presence.status === 'offline') return seenText(presence.lastSeen);
  const game = getGameById(presence.gameId);
  return game ? <>Jugando a <Link to={`/games/${game.slug}`}>{game.title}</Link></> : 'Jugando';
}

export function FriendList({ friends }: { friends: Friend[] }) {
  const { error, run } = useSocialAction();
  const live = socialService.mode === 'live';
  if (friends.length === 0) {
    return <p className="muted">{live ? 'Todavía no hay nadie. Pasa tu código o tu enlace y aparecerán aquí.' : 'La lista está vacía. Recarga la página para restaurar la demo.'}</p>;
  }
  return (
    <>
      <ul className="people">
        {friends.map(({ id, name, avatar, presence }) => (
          <li key={id}>
            <span className="people__avatar" data-status={presence.status}><Avatar id={avatar} size={44} /></span>
            <span className="people__text"><strong>{name}</strong><small>{presenceText(presence)}</small></span>
            <ConfirmButton label="Quitar" ariaLabel={`Quitar a ${name}`} className="button button--ghost button--small" title={`¿Quitar a ${name}?`} confirm="Quitar" onConfirm={() => void run(() => socialService.removeFriend(id))}>
              Dejaréis de ver vuestras marcas y si estáis conectados. Podéis volver a añadiros cuando queráis.
            </ConfirmButton>
            {live && (
              <ConfirmButton label="Bloquear" ariaLabel={`Bloquear a ${name}`} className="button button--ghost button--small" title={`¿Bloquear a ${name}?`} confirm="Bloquear" onConfirm={() => void run(() => socialService.block(id))}>
                Saldrá de tu lista y no podrá enviarte más solicitudes. No recibirá ningún aviso.
              </ConfirmButton>
            )}
          </li>
        ))}
      </ul>
      {error && <p className="form-error" role="alert">{error}</p>}
    </>
  );
}
