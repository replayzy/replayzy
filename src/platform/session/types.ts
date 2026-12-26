import type { Challenge } from '../challenge/challenge';
import type { RoomClient } from '../multiplayer/roomClient';

export interface SubmitOutcome {
  isRecord: boolean;
  best: number;
  previousBest: number | null;
  /** `null` si la partida no venía de un reto (o era de otra tabla). */
  challengeBeaten: boolean | null;
}

/**
 * Todo lo que un juego puede pedirle a la plataforma. Los juegos no tocan
 * localStorage ni la red: así el día que haya cuentas no habrá que cambiarlos.
 */
export interface GameSession {
  readonly gameId: string;
  readonly playerName: string;
  readonly challenge: Challenge | null;
  readonly muted: boolean;
  /** Modo tranquilo: el juego va más despacio. */
  readonly calm: boolean;
  readonly reducedMotion: boolean;
  /** Sala en tiempo real. Hoy siempre es `null`: todavía no hay servidor. */
  readonly room: RoomClient | null;
  setMuted(muted: boolean): void;
  setCalm(calm: boolean): void;
  /** Avisa de que empieza una partida (recientes y recomendaciones). */
  start(): void;
  best(board?: string): number | null;
  submit(score: number, board?: string): SubmitOutcome;
  /** Progreso propio del juego. Llega sin validar: comprueba su forma al leerlo. */
  readSave(): unknown;
  writeSave(data: unknown): void;
  /** Comparte un reto con esta puntuación. */
  shareChallenge(score: number, board?: string): Promise<ShareOutcome>;
}

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';
