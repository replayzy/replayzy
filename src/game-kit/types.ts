import type { SoundName, Voice } from './audio';
import type { Tune } from './music';

/** `tap`: tocar. `swipe`: dibujar una raya. `drag`: llevar algo a otro sitio. `steer`: girar. `run`: moverse y saltar. */
export type Gesture = 'tap' | 'swipe' | 'drag' | 'steer' | 'run';

/** Zona visible en unidades del juego. Cambia si se gira el móvil o se pone a pantalla completa. */
export interface View {
  width: number;
  height: number;
  /** Alto que tapa el marcador por arriba, y los botones táctiles por abajo. */
  top: number;
  bottom: number;
}

export interface PointerInput {
  type: 'down' | 'move' | 'up' | 'cancel';
  x: number;
  y: number;
  /** `false` con ratón: útil para dar más margen al dedo. */
  touch: boolean;
}

export interface HudItem {
  label: string;
  value: string;
  /** Resalta el dato (récord en curso, poco tiempo...). */
  hot?: boolean;
}

export interface GameResult {
  outcome: 'won' | 'lost' | 'finished';
  headline: string;
  detail?: string;
  /** Puntuación de la partida. En juegos con estrellas la calcula el kit. */
  score?: number;
  /** De 0 a 3, solo en juegos por niveles con estrellas. */
  stars?: number;
  stats?: { label: string; value: string }[];
}

/** Una partida en marcha. El kit la crea, la actualiza y la dibuja. */
export interface Scene {
  /** Paso fijo de `STEP` segundos: la simulación es igual en todos los dispositivos. */
  update(dt: number): void;
  render(ctx: CanvasRenderingContext2D, view: View): void;
  hud?(): HudItem[];
  onPointer?(input: PointerInput): void;
  onAction?(action: string, down: boolean): void;
}

export interface SceneApi {
  /** Nivel, circuito o modo elegido. '' si el juego no tiene. */
  level: string;
  /** Vista actual; el mismo objeto se actualiza al cambiar de tamaño. */
  view: Readonly<View>;
  /** Semilla de la partida. Usa `createRng(seed)` en vez de `Math.random`. */
  seed: number;
  reducedMotion: boolean;
  /** Marca a batir si se ha entrado por un reto de esta tabla. */
  target: number | null;
  best: number | null;
  isHeld(action: string): boolean;
  play(sound: SoundName, pitch?: number): void;
  finish(result: GameResult): void;
  readData(): unknown;
  writeData(data: unknown): void;
}

export interface LevelOption {
  id: string;
  name: string;
  hint?: string;
  /** Dibujo para el selector, como trazado SVG. */
  shape?: { path: string; viewBox: string };
}

export interface LevelSet {
  /** "Nivel", "Circuito"... */
  noun: string;
  items: LevelOption[];
  /** `sequential`: cada nivel se abre al superar el anterior. */
  unlock: 'sequential' | 'all';
  /** `stars`: la puntuación es el total de estrellas. `perLevel`: una tabla por nivel. */
  scoring: 'stars' | 'perLevel';
}

export interface TouchButton {
  action: string;
  label: string;
  icon: 'left' | 'right' | 'up' | 'down' | 'bolt';
  side: 'left' | 'right';
}

export interface CanvasGameConfig {
  /** Tamaño mínimo garantizado, en unidades del juego. El lienzo llena siempre todo el hueco. */
  view: { landscape: { width: number; height: number }; portrait: { width: number; height: number } };
  background: string;
  /** Letra de los textos dibujados en el lienzo. Cárgala en `theme.css`. */
  font?: string;
  /** Gesto que se enseña con un dibujo al empezar la primera partida. */
  gesture?: Gesture;
  music?: Tune;
  /** Timbre de los efectos: así no suenan igual dos juegos. */
  voice?: Voice;
  /** `false` en juegos sin prisa, donde el modo tranquilo no aporta nada. */
  calm?: boolean;
  /** `event.code` del teclado -> acción. */
  keys?: Record<string, string>;
  touchButtons?: TouchButton[];
  levels?: LevelSet;
  create(api: SceneApi): Scene;
}

export const STEP = 1 / 120;
