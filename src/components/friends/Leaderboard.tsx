import { useState } from 'react';
import type { Friend } from '@/platform/social/types';
import { socialGames } from '@/platform/registry/registry';
import { formatScore, isBetter, MAIN_BOARD } from '@/platform/registry/score';
import { usePlayer } from '@/platform/player/usePlayer';
import { Avatar } from '../Avatar';

/** Clasificación entre tú (marca real) y tus amigos, por juego y tabla. */
export function Leaderboard({ friends }: { friends: Friend[] }) {
  const { profile, records } = usePlayer();
  const boards = socialGames().flatMap((game) =>
    Object.entries(game.score.boards ?? { [MAIN_BOARD]: '' }).map(([board, name]) => ({
      key: `${game.id}/${board}`, game, board, label: name ? `${game.title}: ${name}` : game.title,
    })),
  );
  const [selected, setSelected] = useState(boards[0]?.key);
  const current = boards.find((item) => item.key === selected) ?? boards[0];
  if (!current) return null;

  const { game, board } = current;
  const own = records[game.id]?.[board]?.value;
  const rows = [
    { id: 'me', name: `${profile.name} (tú)`, avatar: profile.avatar, value: own },
    ...friends.map((friend) => ({ id: friend.id, name: friend.name, avatar: friend.avatar, value: friend.records[game.id]?.[board] })),
  ].sort((a, b) => {
    if (a.value === undefined) return b.value === undefined ? 0 : 1;
    if (b.value === undefined) return -1;
    return isBetter(a.value, b.value, game.score.order) ? -1 : 1;
  });

  return (
    <div className="leaderboard">
      <label>
        Juego
        <select value={current.key} onChange={(event) => setSelected(event.target.value)}>
          {boards.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
        </select>
      </label>
      <ol>
        {rows.map((row) => (
          <li key={row.id} data-me={row.id === 'me' || undefined}>
            <Avatar id={row.avatar} size={32} />
            <span>{row.name}</span>
            <strong>{row.value === undefined ? 'Sin marca' : formatScore(row.value, game.score.format)}</strong>
          </li>
        ))}
      </ol>
    </div>
  );
}
