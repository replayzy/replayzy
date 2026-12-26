import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import type { CanvasGameConfig, PointerInput, Scene, View } from './types';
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

interface LoopOptions {
  config: CanvasGameConfig;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  sceneRef: RefObject<Scene | null>;
  view: View;
  /** Cambia con cada partida: así se ve antes de que empiece a moverse. */
  drawKey: unknown;
  running: boolean;
  /** Velocidad del juego: 1 es la normal. */
  speed: number;
  /** Segundos de partida jugados. */
  clock: RefObject<number>;
  onFrame: () => void;
}

/** Tamaño del lienzo, bucle de paso fijo y puntero. */
export function useCanvasLoop({ config, canvasRef, sceneRef, view, drawKey, running, speed, clock, onFrame }: LoopOptions) {
  const scaleRef = useRef(1);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const draw = () => {
      const ratio = canvas.width / (view.width || 1);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.fillStyle = config.background;
      ctx.fillRect(0, 0, view.width, view.height);
      ctx.save();
      sceneRef.current?.render(ctx, view);
      ctx.restore();
    };

    const resize = () => {
      const { clientWidth, clientHeight } = canvas;
      if (clientWidth === 0 || clientHeight === 0) return;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      canvas.width = Math.round(clientWidth * pixelRatio);
      canvas.height = Math.round(clientHeight * pixelRatio);
      const touch = window.matchMedia('(pointer: coarse)').matches;
      scaleRef.current = measure(config, view, clientWidth, clientHeight, touch);
      draw();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    let frame = 0;
    if (running) {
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
        onFrame();
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [config, canvasRef, sceneRef, view, drawKey, running, speed, clock, onFrame]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !running) return;
    let active: number | null = null;

    const send = (type: PointerInput['type'], event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      sceneRef.current?.onPointer?.({
        type,
        x: (event.clientX - rect.left) / scaleRef.current,
        y: (event.clientY - rect.top) / scaleRef.current,
        touch: event.pointerType !== 'mouse',
      });
    };
    const down = (event: PointerEvent) => {
      if (active !== null || event.button !== 0) return;
      active = event.pointerId;
      canvas.setPointerCapture(event.pointerId);
      event.preventDefault();
      send('down', event);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId === active || (active === null && event.pointerType === 'mouse')) send('move', event);
    };
    const end = (type: 'up' | 'cancel') => (event: PointerEvent) => {
      if (event.pointerId !== active) return;
      active = null;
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
  }, [canvasRef, sceneRef, running]);
}
