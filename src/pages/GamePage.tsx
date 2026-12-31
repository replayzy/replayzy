import { Suspense, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { Share2 } from 'lucide-react';
import { CATEGORIES } from '@/platform/registry/categories';
import { games, getGameBySlug } from '@/platform/registry/registry';
import { relatedGames } from '@/platform/registry/recommend';
import type { GameEntry } from '@/platform/registry/types';
import { parseChallenge } from '@/platform/challenge/challenge';
import { useGameGuide } from '@/platform/content/content';
import { shareLink } from '@/platform/share';
import { CategoryIcon } from '@/components/CategoryIcon';
import { FavoriteButton } from '@/components/FavoriteButton';
import { GameTile } from '@/components/GameTile';
import { GameStage } from '@/components/GameStage';
import { InstallButton } from '@/components/InstallButton';
import { GuideText } from '@/components/GuideText';
import { PlayerRecords } from '@/components/PlayerRecords';
import { NotFoundPage } from './NotFoundPage';

/** Los que caben al lado del juego; el resto va debajo. */
const BESIDE = 21;

/** El juego en grande, lo imprescindible debajo y otros juegos al lado. */
export function GamePage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const game = getGameBySlug(slug);
  const [message, setMessage] = useState('');
  const challenge = useMemo(() => (game ? parseChallenge(params, game) : null), [params, game]);
  // Solo cuenta el código con el que se llega: al crear una sala la dirección cambia sola.
  const [invite] = useState(() => params.get('sala'));
  if (!game) return <NotFoundPage />;

  const others = relatedGames(games, game, games.length);
  const [near, rest] = [others.slice(0, BESIDE), others.slice(BESIDE)];
  const category = CATEGORIES[game.category];
  const share = async () => {
    const result = await shareLink(`/games/${game.slug}`, `${game.title}: ${game.tagline}`, game.title);
    setMessage({ shared: '¡Compartido!', copied: 'Enlace copiado', cancelled: '', failed: 'No se ha podido copiar' }[result]);
  };

  return (
    <div className="game-page">
      <div className="game-page__main">
        <GameStage game={game} challenge={challenge} invite={invite} />
        <div className="game-bar">
          <div>
            <h1>{game.title}</h1>
            <p>{game.tagline}</p>
          </div>
          <div className="game-bar__actions">
            <span className="game-bar__message" aria-live="polite">{message}</span>
            <InstallButton game={game} />
            <FavoriteButton game={game} showLabel />
            <button type="button" className="button" onClick={share}><Share2 aria-hidden size={18} /> Compartir</button>
          </div>
        </div>
        <div className="game-info">
          <section aria-labelledby="how">
            <h2 id="how">Cómo se juega</h2>
            <ol className="howto">{game.howToPlay.map((line) => <li key={line}>{line}</li>)}</ol>
            <div className="controls-table">
              <ControlList title="Ordenador" hints={game.controls.desktop} />
              {game.mobile.supported && <ControlList title="Móvil y tablet" hints={game.controls.touch} />}
            </div>
          </section>
          <section aria-labelledby="records">
            <h2 id="records">Tus marcas</h2>
            <PlayerRecords game={game} />
          </section>
          <section aria-labelledby="ways">
            <h2 id="ways">Formas de jugar</h2>
            <Ways game={game} />
          </section>
          <section aria-labelledby="about">
            <h2 id="about">De qué va</h2>
            <p>{game.description}</p>
            <ul className="chips">
              <li><Link to={`/categories/${game.category}`}><CategoryIcon id={game.category} size={16} /> {category.name}</Link></li>
              {game.tags.map((tag) => <li key={tag}><Link to={`/games?q=${encodeURIComponent(tag)}`}>{tag}</Link></li>)}
            </ul>
          </section>
          <Suspense><GameGuide game={game} /></Suspense>
        </div>
      </div>
      <aside className="game-page__more" aria-labelledby="more">
        <h2 id="more">Más juegos</h2>
        <ul className="tiles">{near.map((item, i) => <GameTile key={item.id} game={item} size={i % 5 === 0 && i < 16 ? 'm' : 's'} />)}</ul>
      </aside>
      <ul className="tiles game-page__rest" aria-label="Todavía más juegos">{rest.map((item, i) => <GameTile key={item.id} game={item} size={i % 9 === 4 && i < rest.length - 9 ? 'm' : 's'} />)}</ul>
    </div>
  );
}

function GameGuide({ game }: { game: GameEntry }) {
  const guide = useGameGuide(game.path);
  return guide && <GuideText guide={guide} title={`Guía de ${game.title}`} />;
}

/** Todas las formas de jugar que tiene este juego. */
function Ways({ game }: { game: GameEntry }) {
  return (
    <dl className="ways">
      {game.versus && <div><dt>Duelo</dt><dd>Dos personas en el mismo tablero, en línea o en la misma pantalla.</dd></div>}
      <div><dt>Party</dt><dd>Hasta ocho personas a la vez con un enlace, o por turnos en un solo móvil.</dd></div>
      <div><dt>Reto del día</dt><dd>La misma partida para todo el mundo. Mañana, otra.</dd></div>
    </dl>
  );
}

function ControlList({ title, hints }: { title: string; hints: { input: string; action: string }[] }) {
  return (
    <div>
      <h3>{title}</h3>
      <dl>
        {hints.map((hint) => <div key={hint.input}><dt>{hint.input}</dt><dd>{hint.action}</dd></div>)}
      </dl>
    </div>
  );
}
