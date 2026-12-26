import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { Share2, UsersRound } from 'lucide-react';
import { CATEGORIES } from '@/platform/registry/categories';
import { games, getGameBySlug } from '@/platform/registry/registry';
import { relatedGames } from '@/platform/registry/recommend';
import { parseChallenge } from '@/platform/challenge/challenge';
import { shareLink } from '@/platform/share';
import { CategoryIcon } from '@/components/CategoryIcon';
import { FavoriteButton } from '@/components/FavoriteButton';
import { GameGrid } from '@/components/GameGrid';
import { GameStage } from '@/components/GameStage';
import { PlayerRecords } from '@/components/PlayerRecords';
import { Section } from '@/components/Section';
import { worldStyle } from '@/components/worldStyle';
import { NotFoundPage } from './NotFoundPage';

export function GamePage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const game = getGameBySlug(slug);
  const [message, setMessage] = useState('');
  const challenge = useMemo(() => (game ? parseChallenge(params, game) : null), [params, game]);
  if (!game) return <NotFoundPage />;

  const category = CATEGORIES[game.category];
  const share = async () => {
    const result = await shareLink(`/games/${game.slug}`, `Juega a ${game.title} en Replayzy:`);
    setMessage({ shared: '¡Compartido!', copied: 'Enlace copiado', cancelled: '', failed: 'No se ha podido copiar' }[result]);
  };

  return (
    <div className="game-page" data-game={game.slug} style={worldStyle(game)}>
      <GameStage game={game} challenge={challenge} />

      <div className="game-page__body">
        <div className="game-bar">
          <div>
            <h1>{game.title}</h1>
            <p>{game.tagline}</p>
          </div>
          <div className="game-bar__actions">
            <span className="game-bar__message" aria-live="polite">{message}</span>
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
          {/* Aquí se añadirán el ranking de amigos y las salas cuando exista el servidor. */}
          <aside aria-labelledby="records">
            <h2 id="records">Tus marcas</h2>
            <PlayerRecords game={game} />
            <Link className="button" to="/friends"><UsersRound aria-hidden size={18} /> Retar a alguien</Link>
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

        <Section title="Prueba otro"><GameGrid games={relatedGames(games, game).slice(0, 3)} /></Section>
      </div>
    </div>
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
