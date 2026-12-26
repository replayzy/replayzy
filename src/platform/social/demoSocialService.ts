import type { SocialService, SocialState } from './types';

/** Implementación en memoria: nada sale del navegador y todo se reinicia al recargar. */
export function createDemoSocialService(initial: SocialState): SocialService {
  let state = initial;
  const listeners = new Set<() => void>();
  const set = (next: SocialState) => {
    state = next;
    listeners.forEach((listener) => listener());
  };
  const withoutRequest = (id: string) => state.requests.filter((request) => request.id !== id);

  return {
    mode: 'demo',
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    async acceptRequest(id) {
      const request = state.requests.find((item) => item.id === id);
      if (!request) return;
      set({
        friends: [...state.friends, { ...request.from, presence: { status: 'online' }, records: {} }],
        requests: withoutRequest(id),
      });
    },
    async rejectRequest(id) {
      set({ ...state, requests: withoutRequest(id) });
    },
    async removeFriend(id) {
      set({ ...state, friends: state.friends.filter((friend) => friend.id !== id) });
    },
  };
}
