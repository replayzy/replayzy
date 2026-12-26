import type { Challenge } from '../challenge/challenge';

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
  readonly avatar: string;
  readonly challenge: Challenge | null;
  readonly muted: boolean;
  /** Modo tranquilo: el juego va más despacio. */
  readonly calm: boolean;
  readonly reducedMotion: boolean;
  /** Código de sala si se ha entrado por una invitación. */
  readonly invite: string | null;
  /** Deja el código en la dirección: al recargar se vuelve a la sala. */
  showRoom(code: string | null): void;
  setAvatar(avatar: string): void;
  setName(name: string): void;
  setMuted(muted: boolean): void;
  setCalm(calm: boolean): void;
  /** En el móvil, el juego pasa a ocupar toda la pantalla. */
  immerse(): void;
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
