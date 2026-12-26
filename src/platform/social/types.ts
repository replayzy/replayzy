/** Contratos de Replayzy Friends. La interfaz solo conoce esto, nunca la implementación. */
export type Presence =
  | { status: 'offline'; lastSeen: number }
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

export interface FriendRequest {
  id: string;
  from: PublicProfile;
}

export interface SocialState {
  friends: Friend[];
  requests: FriendRequest[];
}

export interface SocialService {
  /** `demo`: datos inventados. `live`: servidor real. La interfaz avisa según este valor. */
  readonly mode: 'demo' | 'live';
  getSnapshot(): SocialState;
  subscribe(listener: () => void): () => void;
  acceptRequest(requestId: string): Promise<void>;
  rejectRequest(requestId: string): Promise<void>;
  removeFriend(friendId: string): Promise<void>;
}
