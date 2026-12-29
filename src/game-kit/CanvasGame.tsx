import { useCallback, useEffect, useRef, useState } from 'react';
import { LogOut, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { GameProps } from '@/platform/registry/types';
import type { PartyLink } from '@/platform/multiplayer/partyLink';
import { formatScore, isBetter, MAIN_BOARD } from '@/platform/registry/score';
import type { CanvasGameConfig, GameResult, HudItem, Rival, Scene, Versus, View } from './types';
import { payRun, upgradeLevel, wornSkin } from './bag';
import type { BagSave } from './bag';
import { awardsOf } from './awards';
import type { Award } from './awards';
import { playSound, setVoice, unlockAudio } from './audio';
import { dailyRun, liveStreak, recordDaily } from './daily';
import { setCanvasFont } from './draw';
import { GestureHint } from './GestureHint';
import { playTune } from './music';
import { randomSeed } from './math';
import { isUnlocked, readKitSave, suggestedLevel, totalStars } from './progress';
import { LevelPicker } from './LevelPicker';
import { PartyLayer } from './party/PartyLayer';
import { usePartyRound, usePartyState } from './party/usePartyRound';
import { ResultScreen } from './ResultScreen';
import type { FinishedRun } from './ResultScreen';
import { ShopScreen } from './ShopScreen';
import { StartScreen } from './StartScreen';
import { TouchControls } from './TouchControls';
import { useActions } from './useActions';
import { useCanvasLoop } from './useCanvasLoop';

type Phase = 'menu' | 'playing' | 'paused' | 'over' | 'party';

/** Una partida concreta: con esto se puede repetir igual. */
interface Run {
  kind: 'solo' | 'daily' | 'party';
  level: string;
  seed: number;
  versus?: Versus | null;
  rivals?: () => Rival[];
}

const HUD_INTERVAL = 80;
const CALM_SPEED = 0.7;
const nobody = () => [];

/** Convierte una configuración en el componente que carga la plataforma. */
export function createCanvasGame(config: CanvasGameConfig) {
  return function Game(props: GameProps) {
    return <CanvasGame config={config} {...props} />;
  };
}

function CanvasGame({ config, game, session }: GameProps & { config: CanvasGameConfig }) {
  const { levels } = config;
  const { challenge } = session;
  const starred = levels?.scoring === 'stars';
  const [phase, setPhase] = useState<Phase>(session.invite ? 'party' : 'menu');
  const [level, setLevel] = useState(() => {
    if (!levels) return '';
    const invited = levels.items.find((item) => item.id === challenge?.board);
    return invited?.id ?? suggestedLevel(levels, readKitSave(session.readSave()));
  });
  const [shop, setShop] = useState(false);
  /** Aspecto que se está mirando en la tienda, comprado o no. */
  const [preview, setPreview] = useState<string | null>(null);
  const [current, setCurrent] = useState<Run | null>(null);
  const [finished, setFinished] = useState<FinishedRun | null>(null);
  const [hud, setHud] = useState<HudItem[]>([]);
  const [firstRun, setFirstRun] = useState(false);
  const [link, setLink] = useState<PartyLink | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const clock = useRef(0);
  const lastHud = useRef(0);
  const [view] = useState<View>(() => ({ width: 1, height: 1, top: 0, bottom: 0 }));

  useEffect(() => {
    setVoice(config.voice ?? {});
    setCanvasFont(config.font ?? "'Lilita One'");
    if (config.font) void document.fonts.load(`20px ${config.font}`);
  }, [config]);

  // La partida dura más que un render: siempre debe hablar con la sesión actual.
  const sessionRef = useRef(session);
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const save = readKitSave(session.readSave());
  const canCalm = config.calm !== false;
  const calm = session.calm && canCalm && phase !== 'party';
  const today = dailyRun(game.slug, levels);

  const boardOf = (levelId: string) => (levels?.scoring === 'perLevel' ? levelId : MAIN_BOARD);
  const best = session.best(boardOf(level));
  const skin = config.bag ? wornSkin(config.bag, save.bag) : '';

  const finishRef = useRef<(result: GameResult | null) => void>(() => {});
  const launch = (run: Run) => {
    const board = boardOf(run.level);
    // Una partida tranquila no compite con las demás, salvo en juegos de estrellas.
    const unranked = run.kind === 'solo' && calm && !starred;
    unlockAudio();
    session.start();
    setCurrent(run);
    setFinished(null);
    clock.current = 0;
    let done = false;
    const end = (result: GameResult | null) => {
      if (done) return;
      done = true;
      if (run.kind === 'party') round.finish(result);
      settle(run, result ?? { outcome: 'finished', headline: '¡Tiempo!', ...(starred ? { stars: 0 } : timed ? {} : { score: scene.live?.() ?? 0 }) }, unranked);
    };
    const scene = config.create({
      level: run.level,
      versus: run.versus ?? null,
      party: run.kind === 'party',
      rivals: run.rivals ?? nobody,
      view,
      seed: run.seed,
      reducedMotion: session.reducedMotion,
      target: run.kind === 'solo' && challenge?.board === board ? challenge.score : null,
      best: run.kind === 'party' ? null : session.best(board),
      skin,
      // En una Party y en el reto del día todo el mundo sale con lo mismo.
      upgrade: (id) => (config.bag && run.kind === 'solo' ? upgradeLevel(config.bag, readKitSave(sessionRef.current.readSave()).bag, id) : 0),
      isHeld,
      play: (sound, pitch) => {
        if (!sessionRef.current.muted) playSound(sound, pitch);
      },
      finish: end,
      readData: () => readKitSave(sessionRef.current.readSave()).data,
      writeData: (data) => {
        if (unranked) return;
        sessionRef.current.writeSave({ ...readKitSave(sessionRef.current.readSave()), data });
      },
    });
    sceneRef.current = scene;
    finishRef.current = end;
    setHud(scene.hud?.() ?? []);
  };
  const timed = game.score.order === 'asc';

  const partyState = usePartyState(link);
  const round = usePartyRound({
    link, state: partyState, sceneRef, clock, starred, timed,
    launch: (run) => launch({ kind: 'party', ...run }),
  });

  const start = (levelId: string, kind: 'solo' | 'daily' = 'solo') => {
    setFirstRun(kind === 'solo' && best === null);
    if (kind === 'solo') setLevel(levelId);
    launch(kind === 'daily' ? { kind, level: today.level, seed: today.seed } : { kind, level: levelId, seed: randomSeed() });
    setPhase('playing');
  };
  const again = () => (current?.kind === 'daily' ? start(current.level, 'daily') : start(level));

  /** Guarda el resultado: récord, estrellas, reto del día y logros. */
  const settle = (run: Run, result: GameResult, unranked: boolean) => {
    const now = sessionRef.current;
    const stored = readKitSave(now.readSave());
    const watching = run.versus && !run.versus.controls(1) && !run.versus.controls(2);
    const lost = result.outcome === 'lost' || (run.versus && result.winner && !run.versus.controls(result.winner));
    if (!now.muted) playSound(lost ? 'lose' : 'win');
    if (watching || run.versus) return;

    let score = result.score ?? null;
    if (starred && result.stars !== undefined) {
      if (run.kind === 'solo') stored.stars[run.level] = Math.max(stored.stars[run.level] ?? 0, result.stars);
      score = run.kind === 'solo' ? totalStars(levels!, stored) : null;
    }
    if (run.kind === 'daily') {
      const value = starred ? (result.stars ?? 0) * 1e5 - Math.round(clock.current * 10) : (result.score ?? 0);
      const mark = starred ? '★'.repeat(result.stars ?? 0) || '—' : formatScore(value, game.score.format);
      if (starred || result.score !== undefined) stored.daily = recordDaily(stored.daily, today.day, value, mark, (a, b) => isBetter(a, b, starred ? 'desc' : game.score.order));
    }
    const paid = config.bag && !partyIsLocal() ? payRun(config.bag, stored.bag, result.coins ?? 0, result.counts ?? {}) : null;
    if (paid) stored.bag = paid.bag;
    const board = boardOf(run.level);
    const ranked = score !== null && score > 0 && !unranked && !(run.kind === 'party' && partyIsLocal());
    const submitted = ranked ? now.submit(score!, board) : null;
    const awards = awardsOf(game).filter((award) => !stored.awards.includes(award.id) && award.earned({
      score: ranked && !starred ? score : null,
      totalStars: starred ? totalStars(levels!, stored) : 0, wonParty: false, streak: liveStreak(stored.daily, today.day),
    }));
    stored.awards.push(...awards.map(({ id }) => id));
    now.writeSave(stored);
    if (run.kind === 'party') return;
    setFinished({ result, score, submitted, board, awards, daily: run.kind === 'daily' ? stored.daily : null, coins: paid ? (result.coins ?? 0) : 0, missions: paid?.completed ?? [] });
    setPhase('over');
  };
  /** Con el móvil pasando de mano en mano, las marcas no son de quien tiene el perfil. */
  const partyIsLocal = () => link?.getState().local === true;

  const saveBag = (bag: BagSave) => session.writeSave({ ...readKitSave(session.readSave()), bag });

  /** Ganar una Party también tiene su logro. */
  const celebrate = useCallback((): Award[] => {
    const now = sessionRef.current;
    const stored = readKitSave(now.readSave());
    const award = awardsOf(game).find(({ id }) => id === 'party');
    if (!award || stored.awards.includes(award.id)) return [];
    now.writeSave({ ...stored, awards: [...stored.awards, award.id] });
    return [award];
  }, [game]);

  const running = phase === 'playing' || (phase === 'party' && round.stage === 'live');
  useEffect(() => (running && !session.muted && config.music ? (typeof config.music === 'function' ? config.music() : playTune(config.music)) : undefined), [running, session.muted, config]);

  const onFrame = useCallback(() => {
    const now = performance.now();
    if (now - lastHud.current < HUD_INTERVAL) return;
    lastHud.current = now;
    const next = sceneRef.current?.hud?.() ?? [];
    setHud((shown) => (JSON.stringify(shown) === JSON.stringify(next) ? shown : next));
  }, []);
  const pause = useCallback(() => setPhase((now) => (now === 'playing' ? 'paused' : now)), []);

  // Detrás del menú hay una escena viva con el aspecto elegido.
  const backdrop = phase === 'menu' && config.showcase ? (preview ?? skin) : null;
  const speed = calm && backdrop === null ? CALM_SPEED : 1;
  // Solo crece: si cambiara con cada cifra, el tablero daría saltos.
  const hudExtra = useRef(0);
  const [hudRef] = useState(() => (list: HTMLElement | null) => {
    if (!list || typeof ResizeObserver === 'undefined') return;
    hudExtra.current = 0;
    const observer = new ResizeObserver(() => {
      const first = list.firstElementChild as HTMLElement | null;
      if (first) hudExtra.current = Math.max(hudExtra.current, list.offsetHeight - first.offsetHeight);
    });
    observer.observe(list);
    return () => observer.disconnect();
  });
  useCanvasLoop({ config, canvasRef, stageRef, sceneRef, view, drawKey: current, running, backdrop, reducedMotion: session.reducedMotion, speed, hudExtra, clock, onFrame });
  const { set: setAction, isHeld } = useActions({ keys: config.keys, sceneRef, running, still: phase !== 'menu', onPause: pause });

  useEffect(() => {
    const onHide = () => document.hidden && pause();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('blur', pause);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('blur', pause);
    };
  }, [pause]);

  const leaveParty = () => {
    link?.leave();
    session.showRoom(null);
    setLink(null);
    setPhase('menu');
  };
  // Cerrar la página del juego también es salir de la sala, pero se puede volver con el mismo enlace.
  const [askLeave, setAskLeave] = useState(false);

  const nextIndex = levels ? levels.items.findIndex((item) => item.id === level) + 1 : 0;
  const next = levels?.items[nextIndex];
  const canAdvance = levels && next && current?.kind === 'solo' && finished?.result.outcome !== 'lost' && isUnlocked(levels, save, nextIndex);
  const inRound = phase === 'party' && (round.stage === 'live' || round.stage === 'sent' || round.stage === 'hold');

  return (
    <div className="kit" data-phase={phase} data-look={config.look}>
      {config.stage && <canvas ref={stageRef} className="kit-stage" aria-hidden />}
      <canvas ref={canvasRef} className="kit-canvas" aria-label={`Partida de ${game.title}`} role="img" />
      {(phase === 'playing' || phase === 'paused' || phase === 'over' || inRound) && (
        <div className="kit-hud">
          <dl ref={hudRef}>
            {hud.map((item) => (
              <div key={item.label} data-hot={item.hot || undefined}><dt>{item.label}</dt><dd>{item.value}</dd></div>
            ))}
          </dl>
          <div className="kit-hud__buttons">
            <button type="button" className="kit-hud__button" aria-label={session.muted ? 'Activar sonido' : 'Silenciar'} onClick={(event) => { session.setMuted(!session.muted); event.currentTarget.blur(); }}>
              {session.muted ? <VolumeX aria-hidden size={20} /> : <Volume2 aria-hidden size={20} />}
            </button>
            {phase === 'playing' && (
              <button type="button" className="kit-hud__button" aria-label="Pausar" onClick={pause}><Pause aria-hidden size={20} /></button>
            )}
            {inRound && (
              <button type="button" className="kit-hud__button" aria-label="Salir de la Party" onClick={() => setAskLeave(true)}><LogOut aria-hidden size={20} /></button>
            )}
          </div>
        </div>
      )}
      {phase === 'playing' && firstRun && config.gesture && <GestureHint words={config.look === 'studio' ? game.howToPlay[0] : undefined} gesture={config.gesture} touch={window.matchMedia('(pointer: coarse)').matches} />}
      {running && config.touchButtons && <TouchControls buttons={config.touchButtons} onAction={setAction} />}
      {phase === 'menu' && shop && config.bag && (
        <ShopScreen
          config={config.bag}
          bag={save.bag}
          onPreview={setPreview}
          onChange={(bag) => { if (!session.muted) playSound('coin'); saveBag(bag); }}
          onClose={() => { setShop(false); setPreview(null); }}
        />
      )}
      {phase === 'menu' && !shop && (
        <StartScreen
          game={game}
          session={session}
          best={best}
          calm={canCalm}
          save={save}
          daily={today}
          bag={config.bag}
          live={config.showcase !== undefined}
          onShop={() => { unlockAudio(); setShop(true); }}
          onPlay={() => start(level)}
          onDaily={() => start('', 'daily')}
          onParty={() => { session.immerse(); setPhase('party'); }}
        >
          {levels && <LevelPicker levels={levels} save={save} selected={level} rules={game.score} best={session.best} onSelect={setLevel} />}
        </StartScreen>
      )}
      {phase === 'party' && (
        <PartyLayer game={game} session={session} levels={levels} link={link} state={partyState} stage={round.stage} onLink={setLink} onExit={leaveParty} onWin={celebrate} />
      )}
      {phase === 'party' && askLeave && (
        <div className="kit-screen kit-screen--top">
          <div className="kit-panel kit-panel--small">
            <h2 className="kit-title">¿Salir de la Party?</h2>
            <div className="kit-actions">
              <button type="button" className="button button--primary" onClick={() => setAskLeave(false)}>Me quedo</button>
              <button type="button" className="button" onClick={() => { setAskLeave(false); leaveParty(); }}>Salir</button>
            </div>
          </div>
        </div>
      )}
      {phase === 'paused' && (
        <div className="kit-screen">
          <div className="kit-panel kit-panel--small">
            <h2 className="kit-title">Pausa</h2>
            <div className="kit-actions">
              {/* oxlint-disable-next-line jsx-a11y/no-autofocus -- el juego estaba usando el teclado: el foco debe pasar al menú */}
              <button type="button" className="button button--primary" autoFocus onClick={() => setPhase('playing')}><Play aria-hidden size={18} fill="currentColor" /> Seguir</button>
              <button type="button" className="button" onClick={again}><RotateCcw aria-hidden size={18} /> Reiniciar</button>
              <button type="button" className="button button--ghost" onClick={() => setPhase('menu')}>Menú</button>
            </div>
          </div>
        </div>
      )}
      {phase === 'over' && finished && (
        <ResultScreen
          game={game}
          session={session}
          run={finished}
          onReplay={again}
          onNext={canAdvance ? () => start(next.id) : null}
          onMenu={() => setPhase('menu')}
          coin={config.bag?.coin}
          onShop={config.bag ? () => { setPhase('menu'); setShop(true); } : null}
        />
      )}
    </div>
  );
}
