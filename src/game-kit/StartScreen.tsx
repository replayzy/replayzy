import { useRef } from 'react';
import type { ReactNode } from 'react';
import { CalendarDays, ChevronDown, CircleHelp, Flame, Play, Swords, Trophy, Turtle, UsersRound, X } from 'lucide-react';
import type { GameEntry } from '@/platform/registry/types';
import type { GameSession } from '@/platform/session/types';
import { boardName, formatScore } from '@/platform/registry/score';
import { awardsOf } from './awards';
import { AwardsDialog } from './AwardsDialog';
import { liveStreak } from './daily';
import type { KitSave } from './progress';

interface Props {
  game: GameEntry;
  session: GameSession;
  best: number | null;
  /** Muestra el interruptor del modo tranquilo. */
  calm: boolean;
  save: KitSave;
  variant: string;
  daily: { day: number };
  onVariant: (id: string) => void;
  onPlay: () => void;
  onDaily: () => void;
  onParty: () => void;
  /** Selector de niveles. */
  children?: ReactNode;
}

/** Menú del juego: su portada, su logotipo, Jugar y Party. Lo demás está a un toque, en «Modos». */
export function StartScreen({ game, session, best, calm, save, variant, daily, onVariant, onPlay, onDaily, onParty, children }: Props) {
  const modes = useRef<HTMLDialogElement>(null);
  const help = useRef<HTMLDialogElement>(null);
  const trophies = useRef<HTMLDialogElement>(null);
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const hints = touch && game.controls.touch.length > 0 ? game.controls.touch : game.controls.desktop;
  const { challenge } = session;
  const { variants = [] } = game;
  const mode = variants.find(({ id }) => id === variant);
  const played = save.daily?.day === daily.day ? save.daily.mark : null;
  const streak = liveStreak(save.daily, daily.day);
  const awards = awardsOf(game);
  return (
    <div className="kit-screen kit-start">
      <img className="kit-start__cover" src={game.coverUrl} alt="" />
      <div className="kit-menu">
        <h2 className="kit-logo">{game.logoUrl ? <img src={game.logoUrl} alt={game.title} /> : game.title}</h2>
        <div className="kit-dock">
          {challenge && (
            <p className="kit-challenge">
              <Swords aria-hidden size={20} />
              <span>
                <strong>{challenge.from}</strong> te reta: supera {formatScore(challenge.score, game.score.format)}
                {boardName(game, challenge.board) && ` en ${boardName(game, challenge.board)}`}
              </span>
            </p>
          )}
          {children}
          <div className="kit-start__actions">
            <button type="button" className="kit-play" onClick={onPlay}>
              <Play aria-hidden size={26} fill="currentColor" /> <span>Jugar</span>
            </button>
            <button type="button" className="kit-play kit-play--party" onClick={onParty}>
              <UsersRound aria-hidden size={24} /> <span>Party</span>
            </button>
          </div>
          <div className="kit-start__extras">
            {variants.length > 0 || calm ? (
              <button type="button" className="kit-daily" aria-haspopup="dialog" onClick={() => modes.current?.showModal()}>
                <span>{mode?.name ?? 'Más modos'}</span> <ChevronDown aria-hidden size={20} />
              </button>
            ) : (
              <button type="button" className="kit-daily" onClick={onDaily}>
                <CalendarDays aria-hidden size={20} /> <span>{played === null ? 'Reto del día' : `Hoy: ${played}`}</span>
              </button>
            )}
            {awards.length > 0 && (
              <button type="button" className="kit-round" aria-label={`Logros: ${save.awards.length} de ${awards.length}`} title="Logros y marcas" onClick={() => trophies.current?.showModal()}>
                <Trophy aria-hidden size={23} />
              </button>
            )}
            <button type="button" className="kit-round" aria-label="Cómo se juega" title="Cómo se juega" onClick={() => help.current?.showModal()}>
              <CircleHelp aria-hidden size={24} />
            </button>
          </div>
          <p className="kit-start__note" aria-live="polite">
            {calm && session.calm
              ? `Modo tranquilo: todo va más despacio${game.score.format === 'stars' ? '.' : ' y no cuenta para el récord.'}`
              : mode ? <>{mode.hint}{best !== null && <> · <strong>{formatScore(best, game.score.format)}</strong></>}</>
              : best !== null && <>Tu récord: <strong>{formatScore(best, game.score.format)}</strong></>}
          </p>
        </div>
      </div>
      <dialog ref={modes} className="kit-panel kit-help" aria-label="Modos de juego">
        <button type="button" className="kit-round kit-help__close" aria-label="Cerrar" onClick={() => modes.current?.close()}><X aria-hidden size={22} /></button>
        <h3 className="kit-title">Modos</h3>
        <div className="kit-options">
          {variants.length > 0 && [{ id: '', name: 'Clásico', hint: 'El juego de siempre.' }, ...variants].map(({ id, name, hint }) => (
            <button key={id} type="button" className="kit-option" aria-pressed={id === variant} onClick={() => { onVariant(id); modes.current?.close(); }}>
              <strong>{name}</strong><span>{hint}</span>
            </button>
          ))}
          <button type="button" className="kit-option" onClick={() => { modes.current?.close(); onDaily(); }}>
            <strong><CalendarDays aria-hidden size={20} /> Reto del día {streak > 1 && <b title={`${streak} días seguidos`}><Flame aria-hidden size={16} />{streak}</b>}</strong>
            <span>{played === null ? 'La misma partida para todo el mundo. Mañana, otra.' : `Tu marca de hoy: ${played}. Puedes repetirlo.`}</span>
          </button>
          {calm && (
            <button type="button" className="kit-option" role="switch" aria-checked={session.calm} onClick={() => session.setCalm(!session.calm)}>
              <strong><Turtle aria-hidden size={22} /> Modo tranquilo: {session.calm ? 'sí' : 'no'}</strong><span>Todo va más despacio.</span>
            </button>
          )}
        </div>
      </dialog>
      <dialog ref={help} className="kit-panel kit-help" aria-label={`Cómo se juega a ${game.title}`}>
        <button type="button" className="kit-round kit-help__close" aria-label="Cerrar" onClick={() => help.current?.close()}><X aria-hidden size={22} /></button>
        <h3 className="kit-title">Cómo se juega</h3>
        <ol className="kit-howto">{game.howToPlay.map((line) => <li key={line}>{line}</li>)}</ol>
        <dl className="kit-controls">
          {hints.map((hint) => <div key={hint.input}><dt>{hint.input}</dt><dd>{hint.action}</dd></div>)}
        </dl>
      </dialog>
      <AwardsDialog ref={trophies} game={game} session={session} earned={save.awards} />
    </div>
  );
}
