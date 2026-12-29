import type { SoundName, Voice } from './audio';
import type { BagConfig } from './bag';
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
  /** Qué dedo es, en los juegos que aceptan varios. */
  id?: number;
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
  /** Monedas ganadas y contadores para las misiones (juegos con `bag`). */
  coins?: number;
  counts?: Record<string, number>;
  /** En un duelo entre personas, el bando que gana (0 = empate). */
  winner?: 0 | Side;
}

export type Side = 1 | 2;

/** Dos personas en el mismo tablero, en línea o en el mismo dispositivo. */
export interface Versus {
  names: Record<Side, string>;
  /** ¿Este bando se maneja desde este dispositivo? */
  controls(side: Side): boolean;
  /**
   * Manda una jugada. No la apliques aquí: a todos les llega por `onMove`, en el
   * mismo orden, y así los tableros no pueden acabar distintos.
   */
  send(move: unknown): void;
}

/** Otra persona jugando a la vez la misma partida, para dibujar su fantasma. */
export interface Rival {
  id: string;
  name: string;
  color: string;
  /** Lo que devuelve `ghost()` en su pantalla. */
  pos: number[];
}

/** Una partida en marcha. El kit la crea, la actualiza y la dibuja. */
export interface Scene {
  /** Paso fijo de `STEP` segundos: la simulación es igual en todos los dispositivos. */
  update(dt: number): void;
  render(ctx: CanvasRenderingContext2D, view: View): void;
  hud?(): HudItem[];
  onPointer?(input: PointerInput): void;
  onAction?(action: string, down: boolean): void;
  /** Puntuación en este momento: la ven los demás y es la que cuenta si se acaba el tiempo. */
  live?(): number | null;
  /** Posición que se manda a los demás para que dibujen un fantasma. */
  ghost?(): number[];
  /** Jugada de un duelo, propia o ajena. */
  onMove?(move: unknown): void;
  /** Mundo 3D que pinta `CanvasGameConfig.stage`. `render` lo prepara y dibuja lo que va encima. */
  world?: unknown;
}

/** Pintor del mundo 3D, en un lienzo debajo del normal. */
export interface Stage {
  resize(width: number, height: number): void;
  render(world: unknown, moving: boolean): void;
  dispose(): void;
}

export interface SceneApi {
  /** Nivel, circuito o modo elegido. '' si el juego no tiene. */
  level: string;
  /** Duelo entre dos personas. `null` contra la máquina o a solas. */
  versus: Versus | null;
  /** Se está jugando una Party: los rivales son personas. */
  party: boolean;
  /** Los demás en una Party. Vacío a solas. */
  rivals(): Rival[];
  /** Vista actual; el mismo objeto se actualiza al cambiar de tamaño. */
  view: Readonly<View>;
  /** Semilla de la partida. Usa `createRng(seed)` en vez de `Math.random`. */
  seed: number;
  reducedMotion: boolean;
  /** Marca a batir si se ha entrado por un reto de esta tabla. */
  target: number | null;
  best: number | null;
  /** Aspecto elegido. '' si el juego no tiene tienda. */
  skin: string;
  /** Nivel comprado de una mejora. En una Party y en el reto del día, 0 para todos. */
  upgrade(id: string): number;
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
  /** `studio`: menús y marcador sobrios, sin cajas ni manos animadas. */
  look?: 'studio';
  /** Letra de los textos dibujados en el lienzo. Cárgala en `theme.css`. */
  font?: string;
  /** Gesto que se enseña con un dibujo al empezar la primera partida. */
  gesture?: Gesture;
  /** Melodía escrita como texto, o una función que arranca un sonido propio y devuelve cómo pararlo. */
  music?: Tune | (() => () => void);
  /** Timbre de los efectos: así no suenan igual dos juegos. */
  voice?: Voice;
  /** `false` en juegos sin prisa, donde el modo tranquilo no aporta nada. */
  calm?: boolean;
  /** `event.code` del teclado -> acción. */
  keys?: Record<string, string>;
  touchButtons?: TouchButton[];
  /** Cuántos dedos a la vez escucha el juego (1 si no se dice). */
  fingers?: number;
  levels?: LevelSet;
  /** Tienda, mejoras y misiones. */
  bag?: BagConfig;
  /** Para juegos en 3D: `createStage` de `@/game-kit/three`. */
  stage?(canvas: HTMLCanvasElement): Stage;
  /** Escena viva detrás del menú, en lugar de la portada. */
  showcase?(api: SceneApi): Scene;
  create(api: SceneApi): Scene;
}

export const STEP = 1 / 120;
