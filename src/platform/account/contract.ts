import type { PlayerData } from '../player/types';
import type { SocialState } from '../social/types';

/** Lo que viaja entre la web y `server/`. Ambos importan estos tipos. */
export const FRIEND_CODE_LENGTH = 8;

export interface Account {
  id: string;
  /** Código que se comparte para recibir solicitudes. */
  code: string;
}

export interface MeResponse {
  user: Account | null;
}

export interface ProgressResponse {
  /** Sube en cada guardado. Sirve para no pisar lo que haya subido otro dispositivo. */
  rev: number;
  data: PlayerData | null;
}

export interface ProgressRequest {
  rev: number;
  data: PlayerData;
}

export type SocialResponse = SocialState;

export interface ErrorResponse {
  error: string;
  /** Texto listo para enseñar. */
  message: string;
}
