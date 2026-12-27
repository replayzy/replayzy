import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import type { CanvasGameConfig, PointerInput, Scene, SceneApi, Stage, View } from './types';
import { STEP } from './types';

const MAX_PIXEL_RATIO = 2;
const HUD_PIXELS = 60;
const TOUCH_PIXELS = 104;

function measure(config: CanvasGameConfig, view: View, width: number, height: number, touch: boolean): number {
  const base = width >= height ? config.view.landscape : config.view.portrait;
  const scale = Math.min(width / base.width, height / base.height);
  view.width = width / scale;
  view.height = height / scale;
  view.top = HUD_PIXELS / scale;
  view.bottom = touch && config.touchButtons ? TOUCH_PIXELS / scale : 0;
  return scale;
}

const nothing = () => {};
/** Lo justo para la escena de detrás del menú: ni suena ni puntúa. */
const idleApi = (view: View, skin: string, reducedMotion: boolean): SceneApi => ({
  level: '', versus: null, party: false, rivals: () => [], view, seed: 1, reducedMotion, target: null, best: null, skin,
  upgrade: () => 0, isHeld: () => false, play: nothing, finish: nothing, readData: nothing, writeData: nothing,
});

interface LoopOptions {
  config: CanvasGameConfig;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  stageRef: RefObject<HTMLCanvasElement | null>;
  sceneRef: RefObject<Scene | null>;
  view: View;
  /** Cambia con cada partida: así se ve antes de que empiece a moverse. */
  drawKey: unknown;
  running: boolean;
  /** Aspecto que enseña la escena de detrás del menú. `null`: hay partida. */
  backdrop: string | null;
  reducedMotion: boolean;
  /** Velocidad del juego: 1 es la normal. */
  speed: number;
  /** Píxeles que ocupan de más los marcadores si no caben en una fila. */
  hudExtra: RefObject<number>;
  /** Segundos de partida jugados. */
  clock: RefObject<number>;
  onFrame: () => void;
}

/** Tamaño del lienzo, bucle de paso fijo y puntero. */
export function useCanvasLoop({ config, canvasRef, stageRef, sceneRef, view, drawKey, running, backdrop, reducedMotion, speed, hudExtra, clock, onFrame }: LoopOptions) {
  const scaleRef = useRef(1);
  const painter = useRef<Stage | null>(null);
  useEffect(() => () => {
    painter.current?.dispose();
    painter.current = null;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    if (config.stage && stageRef.current) painter.current ??= config.stage(stageRef.current);
    const moving = running || backdrop !== null;
    if (backdrop !== null) sceneRef.current = config.showcase!(idleApi(view, backdrop, reducedMotion));

    const draw = () => {
      view.top = (HUD_PIXELS + hudExtra.current) / scaleRef.current;
      const ratio = canvas.width / (view.width || 1);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (painter.current) ctx.clearRect(0, 0, view.width, view.height);
      else {
        ctx.fillStyle = config.background;
        ctx.fillRect(0, 0, view.width, view.height);
      }
      ctx.save();
      sceneRef.current?.render(ctx, view);
      ctx.restore();
      if (painter.current && sceneRef.current?.world) painter.current.render(sceneRef.current.world, moving);
    };

    const resize = () => {
      const { clientWidth, clientHeight } = canvas;
      if (clientWidth === 0 || clientHeight === 0) return;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      canvas.width = Math.round(clientWidth * pixelRatio);
      canvas.height = Math.round(clientHeight * pixelRatio);
      const touch = window.matchMedia('(pointer: coarse)').matches;
      painter.current?.resize(clientWidth, clientHeight);
      scaleRef.current = measure(config, view, clientWidth, clientHeight, touch);
      draw();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    let frame = 0;
    if (moving) {
      let last = performance.now();
      let pending = 0;
      const tick = (now: number) => {
        pending += Math.min((now - last) / 1000, 0.1) * speed; // tras un parón no se recupera el tiempo perdido
        last = now;
        while (pending >= STEP) {
          sceneRef.current?.update(STEP);
          pending -= STEP;
          clock.current += STEP;
        }
        draw();
        if (running) onFrame();
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [config, canvasRef, stageRef, sceneRef, view, drawKey, running, backdrop, reducedMotion, speed, clock, hudExtra, onFrame]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !running) return;
    const active = new Set<number>();
    const most = config.fingers ?? 1;

    const send = (type: PointerInput['type'], event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      sceneRef.current?.onPointer?.({
        type,
        x: (event.clientX - rect.left) / scaleRef.current,
        y: (event.clientY - rect.top) / scaleRef.current,
        touch: event.pointerType !== 'mouse',
        id: event.pointerId,
      });
    };
    const down = (event: PointerEvent) => {
      if (active.size >= most || event.button !== 0) return;
      active.add(event.pointerId);
      canvas.setPointerCapture(event.pointerId);
      event.preventDefault();
      send('down', event);
    };
    const move = (event: PointerEvent) => {
      if (active.has(event.pointerId) || (active.size === 0 && event.pointerType === 'mouse')) send('move', event);
    };
    const end = (type: 'up' | 'cancel') => (event: PointerEvent) => {
      if (!active.delete(event.pointerId)) return;
      send(type, event);
    };
    const up = end('up');
    const cancel = end('cancel');
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', cancel);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', cancel);
    };
  }, [canvasRef, sceneRef, running, config]);
}
