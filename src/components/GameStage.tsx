import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { ComponentType } from 'react';
import { Link } from 'react-router';
import { LayoutGrid, Maximize, Minimize } from 'lucide-react';
import type { GameEntry, GameProps } from '@/platform/registry/types';
import type { Challenge } from '@/platform/challenge/challenge';
import { useGameSession } from '@/platform/session/useGameSession';
import { worldStyle } from './worldStyle';
import { ErrorBoundary } from './ErrorBoundary';

const components = new Map<string, ComponentType<GameProps>>();

/** El código de cada juego se descarga una vez y solo cuando hace falta. */
function gameComponent(game: GameEntry): ComponentType<GameProps> {
  const known = components.get(game.id);
  if (known) return known;
  const component = lazy(game.load);
  components.set(game.id, component);
  return component;
}

interface LoadedGameProps {
  game: GameEntry;
  challenge: Challenge | null;
  invite: string | null;
  onStart: () => void;
}

function LoadedGame({ game, challenge, invite, onStart }: LoadedGameProps) {
  const session = useGameSession(game, challenge, invite, onStart);
  const Component = gameComponent(game);
  // oxlint-disable-next-line react/static-components -- el componente está memorizado fuera del render
  return <Component game={game} session={session} />;
}

const Loading = ({ game }: { game: GameEntry }) => (
  <div className="stage__loading">
    <img src={game.coverUrl} alt="" />
    <p>{game.logoUrl ? <img src={game.logoUrl} alt={`Cargando ${game.title}…`} /> : `Cargando ${game.title}…`}</p>
  </div>
);

const noop = () => () => {};
/** `false` en el HTML prerenderizado y en la primera pasada; los juegos solo existen en el navegador. */
const useIsClient = () => useSyncExternalStore(noop, () => true, () => false);

interface StageProps {
  game: GameEntry;
  challenge: Challenge | null;
  /** Código de sala de una invitación. */
  invite: string | null;
}

export function GameStage({ game, challenge, invite }: StageProps) {
  const stage = useRef<HTMLDivElement>(null);
  const isClient = useIsClient();
  const [native, setNative] = useState(false);
  /** iPhone no permite pantalla completa real: se simula ocupando toda la ventana. */
  const [expanded, setExpanded] = useState(false);
  const full = native || expanded;

  useEffect(() => {
    const sync = () => setNative(document.fullscreenElement === stage.current && stage.current !== null);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle('is-locked', expanded);
    return () => document.documentElement.classList.remove('is-locked');
  }, [expanded]);

  /** En pantallas pequeñas la partida ocupa todo: ni cabecera ni barra inferior. */
  const immerse = useCallback(() => {
    if (window.matchMedia('(max-width: 760px), (pointer: coarse) and (max-height: 520px)').matches) setExpanded(true);
    else stage.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  const toggle = async () => {
    if (expanded) setExpanded(false);
    else if (document.fullscreenElement) await document.exitFullscreen();
    else {
      try {
        if (!stage.current?.requestFullscreen) throw new Error('sin soporte');
        await stage.current.requestFullscreen();
      } catch {
        setExpanded(true);
      }
    }
  };

  return (
    <div ref={stage} className="stage" data-game={game.slug} style={worldStyle(game)} data-expanded={expanded || undefined}>
      <ErrorBoundary message="Este juego no ha podido cargarse. Puede que haya una versión nueva: recarga la página.">
        <Suspense fallback={<Loading game={game} />}>
          {isClient ? <LoadedGame key={game.id} game={game} challenge={challenge} invite={invite} onStart={immerse} /> : <Loading game={game} />}
        </Suspense>
      </ErrorBoundary>
      <Link className="stage__home" to="/games" aria-label="Más juegos de Replayzy"><LayoutGrid aria-hidden size={18} /> <span>Más juegos</span></Link>
      {game.fullscreen && (
        <button type="button" className="kit-hud__button stage__fullscreen" aria-label={full ? 'Salir de pantalla completa' : 'Pantalla completa'} onClick={(event) => { event.currentTarget.blur(); void toggle(); }}>
          {full ? <Minimize aria-hidden size={20} /> : <Maximize aria-hidden size={20} />}
        </button>
      )}
    </div>
  );
}
