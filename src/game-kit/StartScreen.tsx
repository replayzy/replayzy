import { useRef } from 'react';
import type { ReactNode } from 'react';
import { CalendarDays, CircleHelp, Flame, Play, ShoppingBag, Swords, Target, Trophy, Turtle, UsersRound, X } from 'lucide-react';
import type { GameEntry } from '@/platform/registry/types';
import type { GameSession } from '@/platform/session/types';
import { boardName, formatScore } from '@/platform/registry/score';
import { awardsOf } from './awards';
import { AwardsDialog } from './AwardsDialog';
import { liveStreak } from './daily';
import { activeMissions, missionProgress } from './bag';
import type { BagConfig } from './bag';
import { Coin } from './ShopScreen';
import type { KitSave } from './progress';

interface Props {
  game: GameEntry;
  session: GameSession;
  best: number | null;
  /** Muestra el interruptor del modo tranquilo. */
  calm: boolean;
  save: KitSave;
  bag: BagConfig | undefined;
  /** Hay una escena viva detrás: no hace falta la portada. */
  live: boolean;
  daily: { day: number };
  onShop: () => void;
  onPlay: () => void;
  onDaily: () => void;
  onParty: () => void;
  /** Selector de niveles. */
  children?: ReactNode;
}

/** Menú del juego: su portada, su logotipo, Jugar y Party; y si tiene tienda, misiones y monedas. */
export function StartScreen({ game, session, best, calm, save, bag, live, daily, onShop, onPlay, onDaily, onParty, children }: Props) {
  const help = useRef<HTMLDialogElement>(null);
  const trophies = useRef<HTMLDialogElement>(null);
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const hints = touch && game.controls.touch.length > 0 ? game.controls.touch : game.controls.desktop;
  const { challenge } = session;
  const played = save.daily?.day === daily.day ? save.daily.mark : null;
  const streak = liveStreak(save.daily, daily.day);
  const awards = awardsOf(game);
  const missions = bag ? activeMissions(bag, save.bag) : [];
  return (
    <div className="kit-screen kit-start" data-live={live || undefined}>
      {!live && <img className="kit-start__cover" src={game.coverUrl} alt="" />}
      {bag && <p className="kit-purse" aria-label={`Tienes ${save.bag.coins} ${bag.coin.name}`}><Coin color={bag.coin.color} /> {save.bag.coins}</p>}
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
          {missions.length > 0 && (
            <ul className="kit-missions" aria-label="Misiones">
              {missions.map((mission) => (
                <li key={mission.id}>
                  <Target aria-hidden size={18} />
                  <span>{mission.text}<progress value={missionProgress(mission, save.bag)} max={mission.goal}>{missionProgress(mission, save.bag)} de {mission.goal}</progress></span>
                  <b><Coin color={bag!.coin.color} /> {mission.reward}</b>
                </li>
              ))}
            </ul>
          )}
          <div className="kit-start__actions">
            <button type="button" className="kit-play" onClick={onPlay}>
              <Play aria-hidden size={26} fill="currentColor" /> <span>Jugar</span>
            </button>
            <button type="button" className="kit-play kit-play--party" onClick={onParty}>
              <UsersRound aria-hidden size={24} /> <span>Party</span>
            </button>
          </div>
          <div className="kit-start__extras">
            {bag && (
              <button type="button" className="kit-daily kit-daily--shop" onClick={onShop}>
                <ShoppingBag aria-hidden size={20} /> <span>{bag.title}</span>
              </button>
            )}
            <button type="button" className="kit-daily" title="La misma partida para todo el mundo. Mañana, otra." onClick={onDaily}>
              <CalendarDays aria-hidden size={20} /> <span>{played === null ? 'Reto del día' : `Hoy: ${played}`}</span>
              {streak > 1 && <b title={`${streak} días seguidos`}><Flame aria-hidden size={16} />{streak}</b>}
            </button>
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
              : best !== null && <>Tu récord: <strong>{formatScore(best, game.score.format)}</strong></>}
          </p>
        </div>
      </div>
      <dialog ref={help} className="kit-panel kit-help" aria-label={`Cómo se juega a ${game.title}`}>
        <button type="button" className="kit-round kit-help__close" aria-label="Cerrar" onClick={() => help.current?.close()}><X aria-hidden size={22} /></button>
        <h3 className="kit-title">Cómo se juega</h3>
        <ol className="kit-howto">{game.howToPlay.map((line) => <li key={line}>{line}</li>)}</ol>
        <dl className="kit-controls">
          {hints.map((hint) => <div key={hint.input}><dt>{hint.input}</dt><dd>{hint.action}</dd></div>)}
        </dl>
        {calm && (
          <button type="button" className="kit-option" role="switch" aria-checked={session.calm} onClick={() => session.setCalm(!session.calm)}>
            <strong><Turtle aria-hidden size={22} /> Modo tranquilo: {session.calm ? 'sí' : 'no'}</strong><span>Todo va más despacio.</span>
          </button>
        )}
      </dialog>
      <AwardsDialog ref={trophies} game={game} session={session} earned={save.awards} />
    </div>
  );
}
