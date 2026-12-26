export interface ScoreRecord {
  value: number;
  at: number;
}

export interface HistoryItem extends ScoreRecord {
  gameId: string;
  board: string;
}

export interface PlayerProfile {
  name: string;
  avatar: string;
}

export interface PlayerSettings {
  muted: boolean;
  /** Partidas más lentas, para quien empieza. */
  calm: boolean;
  /** `system` respeta la preferencia del sistema operativo. */
  motion: 'system' | 'reduced';
}

/** Todo lo que se guarda de un jugador. Es JSON plano: se puede subir a una base de datos tal cual. */
export interface PlayerData {
  version: 1;
  profile: PlayerProfile;
  favorites: string[];
  recents: { gameId: string; at: number }[];
  plays: Record<string, number>;
  /** gameId -> tabla -> mejor marca */
  records: Record<string, Record<string, ScoreRecord>>;
  history: HistoryItem[];
  saves: Record<string, unknown>;
  settings: PlayerSettings;
}
