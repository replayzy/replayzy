import { Link } from 'react-router';
import { Dices, Play } from 'lucide-react';
import { gameOfDay, useToday } from '@/platform/registry/daily';
import { games, popularGames } from '@/platform/registry/registry';
import { GameTitle } from './GameTitle';
import { useSurprise } from './useSurprise';
import { worldStyle } from './worldStyle';

/** El juego del día, igual para todos, y un dado para quien no sabe qué elegir. */
export function Today() {
  const day = useToday();
  const surprise = useSurprise();
  const game = (day === null ? undefined : gameOfDay(games, day)) ?? popularGames()[0];
  if (!game) return null;
  return (
    <div className="today">
      <Link className="today__game" to={`/games/${game.slug}`} style={worldStyle(game)}>
        <img src={game.coverUrl} alt="" width={800} height={500} loading="lazy" decoding="async" />
        <span className="today__text">
          <span className="tag">Juego del día</span>
          <GameTitle game={game} />
          <span className="today__play"><Play aria-hidden size={20} fill="currentColor" /> Jugar</span>
        </span>
      </Link>
      <button type="button" className="today__dice" onClick={surprise}>
        <Dices aria-hidden size={76} strokeWidth={1.7} />
        <strong>Sorpréndeme</strong>
        <span>Hay {games.length}. Que elija el dado.</span>
      </button>
    </div>
  );
}
