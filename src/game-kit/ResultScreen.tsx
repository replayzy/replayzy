import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarDays, LayoutGrid, RotateCcw, Share2, ShoppingBag, Target, Trophy } from 'lucide-react';
import type { GameEntry } from '@/platform/registry/types';
import type { GameSession, ShareOutcome, SubmitOutcome } from '@/platform/session/types';
import { formatScore } from '@/platform/registry/score';
import type { Award } from './awards';
import type { BagConfig, Mission } from './bag';
import { Coin } from './ShopScreen';
import type { DailySave } from './progress';
import type { GameResult } from './types';

export interface FinishedRun {
  result: GameResult;
  /** Puntuación enviada a la plataforma y su efecto. `null` si no puntúa (derrota en un nivel). */
  score: number | null;
  submitted: SubmitOutcome | null;
  board: string;
  /** Logros recién conseguidos. */
  awards: Award[];
  /** Solo en el reto del día. */
  daily: DailySave | null;
  /** Monedas ganadas y misiones cumplidas, en juegos con tienda. */
  coins: number;
  missions: Mission[];
}

interface Props {
  game: GameEntry;
  session: GameSession;
  run: FinishedRun;
  onReplay: () => void;
  onNext: (() => void) | null;
  onMenu: () => void;
  coin: BagConfig['coin'] | undefined;
  onShop: (() => void) | null;
}

const SHARE_MESSAGE: Record<ShareOutcome, string> = {
  shared: '¡Reto enviado!',
  copied: 'Enlace del reto copiado. Pégalo donde quieras.',
  cancelled: '',
  failed: 'No se ha podido compartir en este navegador.',
};

export function ResultScreen({ game, session, run, onReplay, onNext, onMenu, coin, onShop }: Props) {
  const { result, score, submitted, board, awards, daily, coins, missions } = run;
  const [message, setMessage] = useState('');
  const main = useRef<HTMLButtonElement>(null);
  const { challenge } = session;

  // Pequeña espera para que una pulsación de la partida no active el botón sin querer.
  useEffect(() => {
    const timer = setTimeout(() => main.current?.focus({ preventScroll: true }), 450);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="kit-screen kit-result" data-outcome={result.outcome}>
      <div className="kit-panel" role="status">
        {daily && <p className="tag kit-record"><CalendarDays aria-hidden size={16} /> Reto del día{daily.streak > 1 && ` · ${daily.streak} días seguidos`}</p>}
        {!daily && submitted?.isRecord && <p className="tag kit-record">{submitted.previousBest === null ? 'Primera marca' : 'Nuevo récord'}</p>}
        <h2 className="kit-title">{result.headline}</h2>
        {result.stars !== undefined && (
          <p className="kit-stars" role="img" aria-label={`${result.stars} de 3 estrellas`}>
            {[1, 2, 3].map((n) => <i key={n} data-on={n <= (result.stars ?? 0) || undefined}>★</i>)}
          </p>
        )}
        {result.stars === undefined && score !== null && <p className="kit-score">{formatScore(score, game.score.format)}</p>}
        {awards.map(({ id, name }) => (
          <p key={id} className="kit-award"><Trophy aria-hidden size={20} /> <span>Logro: <strong>{name}</strong></span></p>
        ))}
        {coin && coins > 0 && <p className="kit-earned"><Coin color={coin.color} /> +{coins}</p>}
        {coin && missions.map(({ id, text, reward }) => (
          <p key={id} className="kit-award"><Target aria-hidden size={20} /> <span>{text}: <strong>+{reward}</strong></span></p>
        ))}
        {result.detail && <p className="kit-lead">{result.detail}</p>}
        {challenge && submitted?.challengeBeaten !== null && submitted && (
          <p className="kit-challenge" data-beaten={submitted.challengeBeaten || undefined}>
            {submitted.challengeBeaten
              ? `¡Has superado el reto de ${challenge.from}!`
              : `La marca de ${challenge.from} aguanta: ${formatScore(challenge.score, game.score.format)}`}
          </p>
        )}
        <dl className="kit-stats">
          {result.stats?.map((stat) => (
            <div key={stat.label}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>
          ))}
          {submitted && (
            <div>
              <dt>{result.stars === undefined ? 'Tu récord' : 'Estrellas en total'}</dt>
              <dd>{formatScore(submitted.best, game.score.format)}</dd>
            </div>
          )}
        </dl>
        <div className="kit-actions">
          {onNext && (
            <button ref={main} type="button" className="button button--primary" onClick={onNext}>
              Siguiente <ArrowRight aria-hidden size={18} />
            </button>
          )}
          <button ref={onNext ? undefined : main} type="button" className={`button ${onNext ? '' : 'button--primary'}`} onClick={onReplay}>
            <RotateCcw aria-hidden size={18} /> Jugar otra vez
          </button>
          {onShop && <button type="button" className="button" onClick={onShop}><ShoppingBag aria-hidden size={18} /> Mejorar</button>}
          {submitted && submitted.best > 0 && (
            <button
              type="button"
              className="button"
              onClick={async () => setMessage(SHARE_MESSAGE[await session.shareChallenge(submitted.best, board)])}
            >
              <Share2 aria-hidden size={18} /> Retar a un amigo
            </button>
          )}
          <button type="button" className="button button--ghost" onClick={onMenu}>
            <LayoutGrid aria-hidden size={18} /> Menú
          </button>
        </div>
        <p className="kit-message" aria-live="polite">{message}</p>
      </div>
    </div>
  );
}
