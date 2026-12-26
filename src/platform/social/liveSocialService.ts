import type { api as Api } from '../account/api';
import type { SocialResponse } from '../account/contract';
import type { SocialService, SocialState } from './types';

/** Amigos reales: cada acción devuelve las listas ya actualizadas. */
export function createLiveSocialService(request: typeof Api): SocialService & { clear(): void } {
  let state: SocialState | null = null;
  /** Descarta respuestas que lleguen después de otra más nueva. */
  let latest = 0;
  const listeners = new Set<() => void>();
  const set = (next: SocialState | null) => {
    state = next;
    listeners.forEach((listener) => listener());
  };
  const call = async (method: 'GET' | 'POST' | 'DELETE', path: string, body?: unknown) => {
    const turn = ++latest;
    const next = await request<SocialResponse>(method, path, body);
    if (turn === latest) set(next);
  };
  return {
    mode: 'live',
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    clear() {
      latest++;
      set(null);
    },
    refresh: () => call('GET', '/friends'),
    sendRequest: (code) => call('POST', '/friends/requests', { code }),
    acceptRequest: (id) => call('POST', `/friends/requests/${id}/accept`),
    rejectRequest: (id) => call('DELETE', `/friends/requests/${id}`),
    cancelRequest: (id) => call('DELETE', `/friends/sent/${id}`),
    removeFriend: (id) => call('DELETE', `/friends/${id}`),
    block: (id) => call('POST', `/blocks/${id}`),
    unblock: (id) => call('DELETE', `/blocks/${id}`),
  };
}
