import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { CalendarDays, Share2, Smartphone, Swords, Trophy, UsersRound } from 'lucide-react';
import { CATEGORIES } from '@/platform/registry/categories';
import { games, getGameBySlug } from '@/platform/registry/registry';
import { relatedGames } from '@/platform/registry/recommend';
import type { GameEntry } from '@/platform/registry/types';
import { parseChallenge } from '@/platform/challenge/challenge';
import { shareLink } from '@/platform/share';
import { CategoryIcon } from '@/components/CategoryIcon';
import { FavoriteButton } from '@/components/FavoriteButton';
import { GameRow } from '@/components/GameRow';
import { GameStage } from '@/components/GameStage';
import { InstallButton } from '@/components/InstallButton';
import { Logo } from '@/components/Logo';
import { PlayerRecords } from '@/components/PlayerRecords';
import { worldStyle } from '@/components/worldStyle';
import { NotFoundPage } from './NotFoundPage';

/** La web de un juego: sin cabecera ni menús de Replayzy, con su propio aspecto de arriba abajo. */
export function GamePage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const game = getGameBySlug(slug);
  const [message, setMessage] = useState('');
  const challenge = useMemo(() => (game ? parseChallenge(params, game) : null), [params, game]);
  // Solo cuenta el código con el que se llega: al crear una sala la dirección cambia sola.
  const [invite] = useState(() => params.get('sala'));
  if (!game) return <NotFoundPage />;

  const category = CATEGORIES[game.category];
  const share = async () => {
    const result = await shareLink(`/games/${game.slug}`, `${game.title}: ${game.tagline}`, game.title);
    setMessage({ shared: '¡Compartido!', copied: 'Enlace copiado', cancelled: '', failed: 'No se ha podido copiar' }[result]);
  };

  return (
    <div className="game-page" data-game={game.slug} style={worldStyle(game)}>
      <GameStage game={game} challenge={challenge} invite={invite} />

      <div className="game-page__body">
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

        <Ways game={game} />

        <div className="game-info">
          <section aria-labelledby="how">
            <h2 id="how">Cómo se juega</h2>
            <ol className="howto">{game.howToPlay.map((line) => <li key={line}>{line}</li>)}</ol>
            <div className="controls-table">
              <ControlList title="Ordenador" hints={game.controls.desktop} />
              {game.mobile.supported && <ControlList title="Móvil y tablet" hints={game.controls.touch} />}
            </div>
          </section>
          <aside aria-labelledby="records">
            <h2 id="records">Tus marcas</h2>
            <PlayerRecords game={game} />
          </aside>
          <section className="game-info__about" aria-labelledby="about">
            <h2 id="about">De qué va</h2>
            <p>{game.description}</p>
            <ul className="chips">
              <li><Link to={`/categories/${game.category}`}><CategoryIcon id={game.category} size={16} /> {category.name}</Link></li>
              {game.tags.map((tag) => <li key={tag}><Link to={`/games?q=${encodeURIComponent(tag)}`}>{tag}</Link></li>)}
            </ul>
          </section>
        </div>
      </div>
      <footer className="game-foot">
        <div className="game-foot__inner">
          <Link to="/" aria-label="Replayzy, inicio"><Logo /></Link>
          <p>{game.title} es un juego de Replayzy. Gratis y sin registro.</p>
          <nav aria-label="Replayzy"><Link to="/games">Todos los juegos</Link><Link to="/friends">Amigos</Link><Link to="/profile">Tu perfil</Link><Link to="/privacy">Privacidad</Link></nav>
        </div>
        <GameRow title="Otros juegos de la casa" games={relatedGames(games, game, 10)} />
      </footer>
    </div>
  );
}

/** Todas las formas de jugar que tiene este juego. */
function Ways({ game }: { game: GameEntry }) {
  return (
    <ul className="ways" aria-label="Formas de jugar">
      {game.versus && <li><Swords aria-hidden size={26} /><strong>Duelo</strong><span>Dos personas en el mismo tablero, en línea o delante de la misma pantalla.</span></li>}
      <li><UsersRound aria-hidden size={26} /><strong>Party</strong><span>Hasta ocho personas a la vez con un código, por equipos o todos contra todos.</span></li>
      <li><Smartphone aria-hidden size={26} /><strong>Un solo móvil</strong><span>Por turnos y sin conexión: juega, pásalo y a ver quién lo mejora.</span></li>
      <li><CalendarDays aria-hidden size={26} /><strong>Reto del día</strong><span>La misma partida para todo el mundo. Mañana, otra.</span></li>
      {game.variants?.map(({ id, name, hint }) => <li key={id}><Trophy aria-hidden size={26} /><strong>{name}</strong><span>{hint}</span></li>)}
    </ul>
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
