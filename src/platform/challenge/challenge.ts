import type { GameDefinition } from '../registry/types';
import { MAIN_BOARD } from '../registry/score';
import { cleanName } from '../player/schema';

/**
 * Retos por enlace: la forma de competir con amigos que funciona sin servidor.
 * El enlace lleva dentro la marca a batir, así que cualquiera puede editarlo:
 * sirve para picarse, no para clasificaciones oficiales.
 */
export interface Challenge {
  score: number;
  board: string;
  from: string;
}

const MAX_SCORE = 1e9;

export function challengePath(game: Pick<GameDefinition, 'slug'>, challenge: Challenge): string {
  const params = new URLSearchParams({ reto: String(Math.round(challenge.score * 100) / 100), de: challenge.from });
  if (challenge.board !== MAIN_BOARD) params.set('tabla', challenge.board);
  return `/games/${game.slug}?${params}`;
}

/** Lee un reto de la URL. Devuelve `null` si falta o no tiene sentido. */
export function parseChallenge(params: URLSearchParams, game: Pick<GameDefinition, 'score'>): Challenge | null {
  const raw = params.get('reto');
  if (raw === null || !/^\d{1,9}(\.\d{1,2})?$/.test(raw)) return null;
  const score = Number(raw);
  const board = params.get('tabla') ?? MAIN_BOARD;
  const knownBoard = board === MAIN_BOARD ? !game.score.boards : Object.hasOwn(game.score.boards ?? {}, board);
  if (score <= 0 || score > MAX_SCORE || !knownBoard) return null;
  return { score, board, from: cleanName(params.get('de') ?? '') || 'Alguien' };
}
