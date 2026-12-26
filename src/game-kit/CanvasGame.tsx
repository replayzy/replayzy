import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { GameProps } from '@/platform/registry/types';
import type { CanvasGameConfig, GameResult, HudItem, Scene, View } from './types';
import { playSound, setVoice, unlockAudio } from './audio';
import { setCanvasFont } from './draw';
import { GestureHint } from './GestureHint';
import { playTune } from './music';
import { randomSeed } from './math';
import { isUnlocked, readKitSave, suggestedLevel, totalStars } from './progress';
import { LevelPicker } from './LevelPicker';
import { ResultScreen } from './ResultScreen';
import type { FinishedRun } from './ResultScreen';
import { StartScreen } from './StartScreen';
import { TouchControls } from './TouchControls';
import { useActions } from './useActions';
import { useCanvasLoop } from './useCanvasLoop';

type Phase = 'menu' | 'playing' | 'paused' | 'over';
const HUD_INTERVAL = 80;
const CALM_SPEED = 0.7;

/** Convierte una configuración en el componente que carga la plataforma. */
export function createCanvasGame(config: CanvasGameConfig) {
  return function Game(props: GameProps) {
    return <CanvasGame config={config} {...props} />;
  };
}

function CanvasGame({ config, game, session }: GameProps & { config: CanvasGameConfig }) {
  const { levels } = config;
  const [phase, setPhase] = useState<Phase>('menu');
  const [level, setLevel] = useState(() => {
    if (!levels) return '';
    const invited = levels.items.find((item) => item.id === session.challenge?.board);
    return invited?.id ?? suggestedLevel(levels, readKitSave(session.readSave()));
  });
  const [run, setRun] = useState<FinishedRun | null>(null);
  const [hud, setHud] = useState<HudItem[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const lastHud = useRef(0);
  const [view] = useState<View>(() => ({ width: 1, height: 1, top: 0, bottom: 0 }));
  const running = phase === 'playing';
  const calm = session.calm && config.calm !== false;
  /** Una partida tranquila no compite con las demás, salvo en juegos de estrellas. */
  const unranked = calm && levels?.scoring !== 'stars';
  const unrankedRef = useRef(unranked);
  const [firstRun, setFirstRun] = useState(false);

  useEffect(() => {
    setVoice(config.voice ?? {});
    setCanvasFont(config.font ?? "'Lilita One'");
    if (config.font) void document.fonts.load(`20px ${config.font}`);
  }, [config]);
  useEffect(() => (running && !session.muted && config.music ? playTune(config.music) : undefined), [running, session.muted, config]);

  // La partida dura más que un render: siempre debe hablar con la sesión actual.
  const sessionRef = useRef(session);
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const save = readKitSave(session.readSave());
  const boardOf = (id: string) => (levels?.scoring === 'perLevel' ? id : undefined);
  const best = session.best(boardOf(level));

  const refreshHud = useCallback(() => {
    const now = performance.now();
    if (now - lastHud.current < HUD_INTERVAL) return;
    lastHud.current = now;
    const next = sceneRef.current?.hud?.() ?? [];
    setHud((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next));
  }, []);
  const pause = useCallback(() => setPhase((current) => (current === 'playing' ? 'paused' : current)), []);

  useCanvasLoop({ config, canvasRef, sceneRef, view, running, speed: calm ? CALM_SPEED : 1, onFrame: refreshHud });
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

  const finish = (levelId: string, result: GameResult) => {
    const current = sessionRef.current;
    const board = levels?.scoring === 'perLevel' ? levelId : undefined;
    let score = result.score ?? null;
    if (levels?.scoring === 'stars' && result.stars !== undefined) {
      const stored = readKitSave(current.readSave());
      stored.stars[levelId] = Math.max(stored.stars[levelId] ?? 0, result.stars);
      current.writeSave(stored);
      score = totalStars(levels, stored);
    }
    if (!current.muted) playSound(result.outcome === 'lost' ? 'lose' : 'win');
    const submitted = score === null || score <= 0 || unrankedRef.current ? null : current.submit(score, board);
    setRun({ result, score, submitted, board });
    setPhase('over');
  };

  const start = (levelId: string) => {
    unlockAudio();
    setFirstRun(best === null);
    unrankedRef.current = unranked;
    session.start();
    setLevel(levelId);
    setRun(null);
    let done = false;
    const board = boardOf(levelId);
    const { challenge } = session;
    sceneRef.current = config.create({
      level: levelId,
      view,
      seed: randomSeed(),
      reducedMotion: session.reducedMotion,
      target: challenge && challenge.board === (board ?? 'main') ? challenge.score : null,
      best: session.best(board),
      isHeld,
      play: (sound, pitch) => {
        if (!sessionRef.current.muted) playSound(sound, pitch);
      },
      finish: (result) => {
        if (done) return;
        done = true;
        finish(levelId, result);
      },
      readData: () => readKitSave(sessionRef.current.readSave()).data,
      writeData: (data) => {
        if (unrankedRef.current) return;
        const { stars } = readKitSave(sessionRef.current.readSave());
        sessionRef.current.writeSave({ stars, data });
      },
    });
    setHud(sceneRef.current.hud?.() ?? []);
    setPhase('playing');
  };

  const nextIndex = levels ? levels.items.findIndex((item) => item.id === level) + 1 : 0;
  const next = levels?.items[nextIndex];
  const canAdvance = levels && next && run?.result.outcome !== 'lost' && isUnlocked(levels, save, nextIndex);

  return (
    <div className="kit" data-phase={phase}>
      <canvas ref={canvasRef} className="kit-canvas" aria-label={`Partida de ${game.title}`} role="img" />
      {phase !== 'menu' && (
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
            {running && (
              <button type="button" className="kit-hud__button" aria-label="Pausar" onClick={pause}><Pause aria-hidden size={20} /></button>
            )}
          </div>
        </div>
      )}
      {running && firstRun && config.gesture && <GestureHint gesture={config.gesture} touch={window.matchMedia('(pointer: coarse)').matches} />}
      {running && config.touchButtons && <TouchControls buttons={config.touchButtons} onAction={setAction} />}
      {phase === 'menu' && (
        <StartScreen game={game} session={session} best={best} calm={config.calm !== false} onPlay={() => start(level)}>
          {levels && <LevelPicker levels={levels} save={save} selected={level} rules={game.score} best={session.best} onSelect={setLevel} />}
        </StartScreen>
      )}
      {phase === 'paused' && (
        <div className="kit-screen">
          <div className="kit-panel kit-panel--small">
            <h2 className="kit-title">Pausa</h2>
            <div className="kit-actions">
              {/* oxlint-disable-next-line jsx-a11y/no-autofocus -- el juego estaba usando el teclado: el foco debe pasar al menú */}
              <button type="button" className="button button--primary" autoFocus onClick={() => setPhase('playing')}><Play aria-hidden size={18} fill="currentColor" /> Seguir</button>
              <button type="button" className="button" onClick={() => start(level)}><RotateCcw aria-hidden size={18} /> Reiniciar</button>
              <button type="button" className="button button--ghost" onClick={() => setPhase('menu')}>Menú</button>
            </div>
          </div>
        </div>
      )}
      {phase === 'over' && run && (
        <ResultScreen
          game={game}
          session={session}
          run={run}
          onReplay={() => start(level)}
          onNext={canAdvance ? () => start(next.id) : null}
          onMenu={() => setPhase('menu')}
        />
      )}
    </div>
  );
}
