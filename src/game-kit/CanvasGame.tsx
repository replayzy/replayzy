import { useCallback, useEffect, useRef, useState } from 'react';
import { LogOut, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { GameProps } from '@/platform/registry/types';
import type { PartyLink } from '@/platform/multiplayer/partyLink';
import { formatScore, isBetter, MAIN_BOARD, variantBoard } from '@/platform/registry/score';
import type { CanvasGameConfig, GameResult, HudItem, Rival, Scene, Versus, View } from './types';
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
import { StartScreen } from './StartScreen';
import { TouchControls } from './TouchControls';
import { useActions } from './useActions';
import { useCanvasLoop } from './useCanvasLoop';

type Phase = 'menu' | 'playing' | 'paused' | 'over' | 'party';

/** Una partida concreta: con esto se puede repetir igual. */
interface Run {
  kind: 'solo' | 'daily' | 'party';
  level: string;
  variant: string;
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
  const variants = game.variants ?? [];
  const starred = levels?.scoring === 'stars';
  const [phase, setPhase] = useState<Phase>(session.invite ? 'party' : 'menu');
  const [level, setLevel] = useState(() => {
    if (!levels) return '';
    const invited = levels.items.find((item) => item.id === challenge?.board);
    return invited?.id ?? suggestedLevel(levels, readKitSave(session.readSave()));
  });
  const [variant, setVariant] = useState(() => variants.find(({ id }) => variantBoard(id) === challenge?.board)?.id ?? '');
  const [current, setCurrent] = useState<Run | null>(null);
  const [finished, setFinished] = useState<FinishedRun | null>(null);
  const [hud, setHud] = useState<HudItem[]>([]);
  const [firstRun, setFirstRun] = useState(false);
  const [link, setLink] = useState<PartyLink | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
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

  const boardOf = (run: Pick<Run, 'level' | 'variant'>) =>
    run.variant ? variantBoard(run.variant) : levels?.scoring === 'perLevel' ? run.level : MAIN_BOARD;
  const best = session.best(boardOf({ level, variant }));

  const finishRef = useRef<(result: GameResult | null) => void>(() => {});
  const launch = (run: Run) => {
    const board = boardOf(run);
    const mode = variants.find(({ id }) => id === run.variant);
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
      variant: run.variant,
      versus: run.versus ?? null,
      rivals: run.rivals ?? nobody,
      view,
      seed: run.seed,
      reducedMotion: session.reducedMotion,
      target: run.kind === 'solo' && challenge?.board === board ? challenge.score : null,
      best: run.kind === 'party' ? null : session.best(board),
      isHeld,
      play: (sound, pitch) => {
        if (!sessionRef.current.muted) playSound(sound, pitch);
      },
      finish: end,
      readData: () => readKitSave(sessionRef.current.readSave()).data,
      writeData: (data) => {
        if (unranked || run.variant) return;
        sessionRef.current.writeSave({ ...readKitSave(sessionRef.current.readSave()), data });
      },
    });
    sceneRef.current = scene;
    finishRef.current = end;
    limitRef.current = mode?.limit ?? Infinity;
    setHud(scene.hud?.() ?? []);
  };
  const timed = game.score.order === 'asc';
  const limitRef = useRef(Infinity);

  const partyState = usePartyState(link);
  const round = usePartyRound({
    link, state: partyState, sceneRef, clock, starred, timed,
    launch: (run) => launch({ kind: 'party', ...run }),
  });

  const start = (levelId: string, kind: 'solo' | 'daily' = 'solo') => {
    setFirstRun(kind === 'solo' && best === null);
    if (kind === 'solo') setLevel(levelId);
    launch(kind === 'daily' ? { kind, level: today.level, variant: '', seed: today.seed } : { kind, level: levelId, variant, seed: randomSeed() });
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
      if (run.kind === 'solo' && !run.variant) stored.stars[run.level] = Math.max(stored.stars[run.level] ?? 0, result.stars);
      score = run.kind === 'solo' && !run.variant ? totalStars(levels!, stored) : null;
    }
    if (run.kind === 'daily') {
      const value = starred ? (result.stars ?? 0) * 1e5 - Math.round(clock.current * 10) : (result.score ?? 0);
      const mark = starred ? '★'.repeat(result.stars ?? 0) || '—' : formatScore(value, game.score.format);
      if (starred || result.score !== undefined) stored.daily = recordDaily(stored.daily, today.day, value, mark, (a, b) => isBetter(a, b, starred ? 'desc' : game.score.order));
    }
    const board = boardOf(run);
    const ranked = score !== null && score > 0 && !unranked && !(run.kind === 'party' && partyIsLocal());
    const submitted = ranked ? now.submit(score!, board) : null;
    const awards = awardsOf(game).filter((award) => !stored.awards.includes(award.id) && award.earned({
      score: ranked && !run.variant && !starred ? score : null,
      totalStars: starred ? totalStars(levels!, stored) : 0, wonParty: false, streak: liveStreak(stored.daily, today.day),
    }));
    stored.awards.push(...awards.map(({ id }) => id));
    now.writeSave(stored);
    if (run.kind === 'party') return;
    setFinished({ result, score, submitted, board, awards, daily: run.kind === 'daily' ? stored.daily : null });
    setPhase('over');
  };
  /** Con el móvil pasando de mano en mano, las marcas no son de quien tiene el perfil. */
  const partyIsLocal = () => link?.getState().local === true;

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
  useEffect(() => (running && !session.muted && config.music ? playTune(config.music) : undefined), [running, session.muted, config]);

  const onFrame = useCallback(() => {
    if (clock.current >= limitRef.current) finishRef.current(null);
    const now = performance.now();
    if (now - lastHud.current < HUD_INTERVAL) return;
    lastHud.current = now;
    const left = limitRef.current - clock.current;
    const next = [
      ...(limitRef.current === Infinity ? [] : [{ label: 'Tiempo', value: String(Math.max(0, Math.ceil(left))), hot: left < 10 }]),
      ...(sceneRef.current?.hud?.() ?? []),
    ];
    setHud((shown) => (JSON.stringify(shown) === JSON.stringify(next) ? shown : next));
  }, []);
  const pause = useCallback(() => setPhase((now) => (now === 'playing' ? 'paused' : now)), []);

  const speed = (calm ? CALM_SPEED : 1) * (variants.find(({ id }) => id === current?.variant)?.speed ?? 1);
  useCanvasLoop({ config, canvasRef, sceneRef, view, drawKey: current, running, speed, clock, onFrame });
  const { set: setAction, isHeld } = useActions({ keys: config.keys, sceneRef, running, onPause: pause });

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
    <div className="kit" data-phase={phase}>
      <canvas ref={canvasRef} className="kit-canvas" aria-label={`Partida de ${game.title}`} role="img" />
      {(phase === 'playing' || phase === 'paused' || phase === 'over' || inRound) && (
        <div className="kit-hud">
          <dl>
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
      {phase === 'playing' && firstRun && config.gesture && <GestureHint gesture={config.gesture} touch={window.matchMedia('(pointer: coarse)').matches} />}
      {running && config.touchButtons && <TouchControls buttons={config.touchButtons} onAction={setAction} />}
      {phase === 'menu' && (
        <StartScreen
          game={game}
          session={session}
          best={best}
          calm={canCalm}
          save={save}
          variant={variant}
          daily={today}
          onVariant={setVariant}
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
        />
      )}
    </div>
  );
}
