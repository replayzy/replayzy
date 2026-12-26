/** Contratos de Replayzy Friends. La interfaz solo conoce esto, nunca la implementación. */
export type Presence =
  /** `lastSeen`: milisegundos desde 1970, o `null` si no se sabe. */
  | { status: 'offline'; lastSeen: number | null }
  | { status: 'online' }
  | { status: 'playing'; gameId: string };

export interface PublicProfile {
  id: string;
  name: string;
  avatar: string;
}

export interface Friend extends PublicProfile {
  presence: Presence;
  /** Marcas públicas: gameId -> tabla -> valor. */
  records: Record<string, Record<string, number>>;
}

export interface SocialState {
  friends: Friend[];
  /** Personas que quieren ser amigas tuyas. */
  requests: PublicProfile[];
  /** Solicitudes que has enviado y siguen pendientes. */
  sent: PublicProfile[];
  blocked: PublicProfile[];
}

/** Todas las acciones reciben el id de la otra persona. */
export interface SocialService {
  /** `demo`: datos inventados. `live`: servidor real. La interfaz avisa según este valor. */
  readonly mode: 'demo' | 'live';
  /** `null` mientras no se ha cargado. */
  getSnapshot(): SocialState | null;
  subscribe(listener: () => void): () => void;
  refresh(): Promise<void>;
  sendRequest(code: string): Promise<void>;
  cancelRequest(userId: string): Promise<void>;
  acceptRequest(userId: string): Promise<void>;
  rejectRequest(userId: string): Promise<void>;
  removeFriend(userId: string): Promise<void>;
  block(userId: string): Promise<void>;
  unblock(userId: string): Promise<void>;
}
