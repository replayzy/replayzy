import type { GameResult, SceneApi } from './types';

/** Contexto de dibujo que acepta cualquier llamada: basta para ejecutar `render` en Node. */
export function fakeContext(): CanvasRenderingContext2D {
  const gradient = { addColorStop: () => {} };
  return new Proxy({ measureText: () => ({ width: 100 }) } as Record<string | symbol, unknown>, {
    get: (target, key) => target[key] ?? (String(key).startsWith('create') ? () => gradient : () => {}),
    set: (target, key, value) => {
      target[key] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

/** `SceneApi` de mentira para jugar partidas completas en los tests. */
export function fakeApi(options: Partial<SceneApi> = {}) {
  const held = new Set<string>();
  const results: GameResult[] = [];
  let data: unknown;
  const api: SceneApi = {
    level: '', versus: null, party: false, rivals: () => [], view: { width: 800, height: 600, top: 60, bottom: 0 }, seed: 1, reducedMotion: true, target: null, best: null,
    skin: '', upgrade: () => 0,
    isHeld: (action) => held.has(action),
    play: () => {},
    finish: (result) => void results.push(result),
    readData: () => data,
    writeData: (next) => {
      data = next;
    },
    ...options,
  };
  return { api, held, results };
}
