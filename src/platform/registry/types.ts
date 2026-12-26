import type { ComponentType } from 'react';
import type { CategoryId } from './categories';
import type { GameSession } from '../session/types';

/** Cómo se comparan y se muestran las puntuaciones de un juego. */
export interface ScoreRules {
  /** Nombre de lo que se puntúa: "Puntos", "Altura", "Tiempo"... */
  label: string;
  /** `desc`: gana la más alta. `asc`: gana la más baja (tiempos). */
  order: 'desc' | 'asc';
  format: 'points' | 'meters' | 'stars' | 'time';
  /** Tablas separadas (por circuito, por modo...). Sin ellas todo va a la tabla `main`. */
  boards?: Record<string, string>;
}

export interface ControlHint {
  input: string;
  action: string;
}

/** Otra forma de jugar al mismo juego, con su propia tabla de récords. */
export interface Variant {
  id: string;
  name: string;
  hint: string;
  /** Velocidad de todo el juego. */
  speed?: number;
  /** Contrarreloj: segundos hasta que se corta la partida. */
  limit?: number;
}

/** Logros propios del juego. */
export interface AwardSet {
  /** Por puntuación en una partida normal: [marca, nombre], de fácil a difícil. */
  score?: [number, string][];
  /** Por estrellas en total. */
  stars?: [number, string][];
  /** Ganar una Party. */
  party: string;
  /** Jugar tres días seguidos el reto del día. */
  daily: string;
}

export interface GameDefinition {
  /** Identificador permanente. Es la clave de los récords: no lo cambies tras publicar. */
  id: string;
  /** Debe coincidir con el nombre de la carpeta. Define la URL `/games/<slug>`. */
  slug: string;
  title: string;
  /** Una frase corta para tarjetas y pantalla de inicio. */
  tagline: string;
  description: string;
  category: CategoryId;
  tags: string[];
  /** Fecha de publicación, `AAAA-MM-DD`. */
  publishedAt: string;
  /** Peso editorial de 0 a 100. No es un número de partidas: se sustituirá por datos reales. */
  popularity: number;
  /** Aparece en el mosaico de portada. */
  featured?: boolean;
  /** Color dominante, en hexadecimal. */
  accent: string;
  /** Colores de su página. `ink` se lee sobre `paper`, y `onPrimary` sobre `primary`. */
  world: { paper: string; ink: string; primary: string; onPrimary: string };
  /** `draft` solo se ve en desarrollo; `beta` se publica con una etiqueta. */
  status: 'published' | 'beta' | 'draft';
  fullscreen: boolean;
  mobile: { supported: boolean; orientation: 'any' | 'portrait' | 'landscape' };
  /** Admite duelos de dos personas en el mismo tablero: la partida entiende `api.versus`. */
  versus?: boolean;
  variants?: Variant[];
  awards?: AwardSet;
  howToPlay: string[];
  controls: { desktop: ControlHint[]; touch: ControlHint[] };
  score: ScoreRules;
}

/** Lo que recibe el componente de cualquier juego. */
export interface GameProps {
  game: GameEntry;
  session: GameSession;
}

export interface GameModule {
  default: ComponentType<GameProps>;
}

/** Definición + lo que el registro añade solo a partir de la carpeta. */
export interface GameEntry extends GameDefinition {
  /** Ruta de la carpeta del juego dentro del repositorio. */
  path: string;
  coverUrl: string;
  /** Logotipo propio (`logo.svg`). Sin él se escribe el título. */
  logoUrl: string | undefined;
  load: () => Promise<GameModule>;
}

/** Ayuda de tipos para `game.ts`. */
export const defineGame = (definition: GameDefinition): GameDefinition => definition;
