import { Link } from 'react-router';
import type { Friend, Presence } from '@/platform/social/types';
import { socialService } from '@/platform/social/useSocial';
import { getGameById } from '@/platform/registry/registry';
import { Avatar } from '../Avatar';

function presenceText(presence: Presence) {
  if (presence.status === 'online') return 'En línea';
  if (presence.status === 'offline') return `Hace ${presence.lastSeen} h`;
  const game = getGameById(presence.gameId);
  return game ? <>Jugando a <Link to={`/games/${game.slug}`}>{game.title}</Link></> : 'Jugando';
}

export function FriendList({ friends }: { friends: Friend[] }) {
  if (friends.length === 0) return <p className="muted">La lista está vacía. Recarga la página para restaurar la demo.</p>;
  return (
    <ul className="people">
      {friends.map((friend) => (
        <li key={friend.id}>
          <span className="people__avatar" data-status={friend.presence.status}><Avatar id={friend.avatar} size={44} /></span>
          <span className="people__text"><strong>{friend.name}</strong><small>{presenceText(friend.presence)}</small></span>
          <button type="button" className="button button--ghost button--small" aria-label={`Quitar a ${friend.name}`} onClick={() => socialService.removeFriend(friend.id)}>Quitar</button>
        </li>
      ))}
    </ul>
  );
}
