import { ROOM_CODE_LENGTH } from './roomCode';

/** Mensajes entre el navegador y el servidor de salas. Los dos usan este archivo. */

/** `libre`: todos contra todos. `equipos`: rojos y azules. `duelo`: dos en el mismo tablero y el resto mira. */
export type PartyMode = 'libre' | 'equipos' | 'duelo';
export type Side = 1 | 2;

export interface PartySettings {
  mode: PartyMode;
  rounds: number;
  /** Segundos por ronda; 0 = hasta que acaben todos. */
  limit: number;
  /** Nivel fijo, o '' para que cambie en cada ronda. */
  level: string;
  /** Variante del juego. '' = la normal. */
  variant: string;
  pranks: boolean;
}

/** Cómo le va (o cómo le fue) a alguien en la ronda. */
export interface Mark {
  score: number | null;
  stars: number | null;
  /** Segundos jugados: desempata. */
  time: number;
  done: boolean;
  /** Solo en duelos: quién ha ganado (0 = empate). */
  winner?: 0 | Side;
  /** Posición en la pista, para que los demás dibujen su fantasma. */
  ghost?: number[];
}

export interface PartyPlayer {
  id: string;
  name: string;
  avatar: string;
  online: boolean;
  team: 0 | 1;
  points: number;
  /** Juega la ronda actual. Quien entra a mitad espera a la siguiente. */
  playing: boolean;
  mark: Mark | null;
  /** Puesto y puntos de la última ronda. */
  place: number | null;
  gained: number;
}

export interface PartyRoom {
  code: string;
  game: string;
  host: string;
  phase: 'lobby' | 'playing' | 'ranking' | 'final';
  settings: PartySettings;
  round: number;
  seed: number;
  /** Nivel de la ronda en curso. */
  level: string;
  /** En duelos, quién lleva cada bando. */
  pair: [string, string] | null;
  players: PartyPlayer[];
  /** Milisegundos hasta el «¡ya!» y hasta el final, contados al enviar el mensaje. */
  goIn: number;
  endsIn: number | null;
}

export interface Identity {
  name: string;
  avatar: string;
}

export type ClientMessage =
  | ({ t: 'create'; game: string; order: 'asc' | 'desc'; settings: PartySettings } & Identity)
  | ({ t: 'join'; code: string; key?: string } & Identity)
  | RoomAction
  | { t: 'ping' };

/** Lo que se puede hacer estando ya dentro de una sala. */
export type RoomAction =
  | { t: 'settings'; settings: PartySettings }
  /** Empieza la primera ronda o la siguiente. */
  | { t: 'start'; level: string }
  | { t: 'mark'; mark: Mark }
  | { t: 'move'; move: unknown }
  | { t: 'react'; n: number }
  | { t: 'prank'; n: number; to: string }
  | { t: 'team' }
  | { t: 'close' }
  | { t: 'lobby' }
  | { t: 'kick'; id: string }
  | ({ t: 'me' } & Identity)
  | { t: 'leave' };

export type PartyEvent =
  | { t: 'room'; room: PartyRoom }
  | { t: 'mark'; id: string; mark: Mark }
  /** Todas las jugadas del duelo van numeradas: quien llega tarde las recibe y las repite. */
  | { t: 'move'; i: number; from: string; move: unknown }
  | { t: 'react'; from: string; n: number }
  | { t: 'prank'; from: string; to: string; n: number };

export type PartyError = 'no_room' | 'full' | 'kicked' | 'too_many' | 'bad_request' | 'closed';

export type ServerMessage =
  | PartyEvent
  | { t: 'joined'; id: string; key: string; room: PartyRoom; moves: unknown[] }
  | { t: 'error'; code: PartyError }
  | { t: 'pong' };

export const MAX_PLAYERS = 8;
export const MAX_MESSAGE = 4096;
export const ROUND_OPTIONS = [1, 3, 5, 8] as const;
export const LIMIT_OPTIONS = [45, 90, 180, 0] as const;
/** Sin chat: solo se pueden mandar estas caras. */
export const REACTIONS = ['😂', '😮', '😎', '😭', '👏', '🔥'] as const;
export const PRANKS = ['tinta', 'niebla', 'terremoto', 'apagón', 'pegatinas'] as const;

type Dict = Record<string, unknown>;
const isDict = (value: unknown): value is Dict => typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '');
const slug = (value: unknown) => (typeof value === 'string' && /^[a-z0-9-]{1,60}$/i.test(value) ? value : '');
const finite = (value: unknown, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : null;
const index = (value: unknown, length: number) => (Number.isInteger(value) && Number(value) >= 0 && Number(value) < length ? Number(value) : null);

export function readSettings(raw: unknown): PartySettings {
  const value = isDict(raw) ? raw : {};
  return {
    mode: value.mode === 'equipos' || value.mode === 'duelo' ? value.mode : 'libre',
    rounds: ROUND_OPTIONS.find((n) => n === value.rounds) ?? 3,
    limit: LIMIT_OPTIONS.find((n) => n === value.limit) ?? 90,
    level: slug(value.level),
    variant: slug(value.variant),
    pranks: value.pranks === true,
  };
}

function readMark(raw: unknown): Mark | null {
  if (!isDict(raw)) return null;
  const ghost = Array.isArray(raw.ghost) ? raw.ghost.slice(0, 8).map((n) => finite(n, -1e6, 1e6) ?? 0) : undefined;
  const winner = raw.winner === 0 || raw.winner === 1 || raw.winner === 2 ? raw.winner : undefined;
  return {
    score: finite(raw.score, 0, 1e9),
    stars: finite(raw.stars, 0, 3),
    time: finite(raw.time, 0, 1e5) ?? 0,
    done: raw.done === true,
    ...(winner === undefined ? {} : { winner }),
    ...(ghost ? { ghost } : {}),
  };
}

const readIdentity = (raw: Dict): Identity => ({ name: text(raw.name, 60), avatar: text(raw.avatar, 20) });

/** Nada de lo que llega por la red se usa sin pasar por aquí. */
export function readClientMessage(raw: string): ClientMessage | null {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isDict(value)) return null;
  switch (value.t) {
    case 'create': {
      const game = slug(value.game);
      return game ? { t: 'create', game, order: value.order === 'asc' ? 'asc' : 'desc', settings: readSettings(value.settings), ...readIdentity(value) } : null;
    }
    case 'join':
      return { t: 'join', code: text(value.code, ROOM_CODE_LENGTH), ...(value.key ? { key: text(value.key, 40) } : {}), ...readIdentity(value) };
    case 'settings':
      return { t: 'settings', settings: readSettings(value.settings) };
    case 'start':
      return { t: 'start', level: slug(value.level) };
    case 'mark': {
      const mark = readMark(value.mark);
      return mark && { t: 'mark', mark };
    }
    case 'move':
      return { t: 'move', move: value.move };
    case 'react': {
      const n = index(value.n, REACTIONS.length);
      return n === null ? null : { t: 'react', n };
    }
    case 'prank': {
      const n = index(value.n, PRANKS.length);
      return n === null ? null : { t: 'prank', n, to: text(value.to, 20) };
    }
    case 'me':
      return { t: 'me', ...readIdentity(value) };
    case 'kick':
      return { t: 'kick', id: text(value.id, 20) };
    case 'team': case 'close': case 'lobby': case 'leave': case 'ping':
      return { t: value.t };
    default:
      return null;
  }
}
