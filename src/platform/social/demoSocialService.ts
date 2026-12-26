import type { SocialService, SocialState } from './types';

/** Implementación en memoria: nada sale del navegador y todo se reinicia al recargar. */
export function createDemoSocialService(initial: SocialState): SocialService {
  let state = initial;
  const listeners = new Set<() => void>();
  const set = (patch: Partial<SocialState>) => {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  };
  const without = <T extends { id: string }>(list: T[], id: string) => list.filter((item) => item.id !== id);

  return {
    mode: 'demo',
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    async refresh() {},
    async sendRequest() {},
    async cancelRequest(id) {
      set({ sent: without(state.sent, id) });
    },
    async acceptRequest(id) {
      const person = state.requests.find((item) => item.id === id);
      if (!person) return;
      set({
        friends: [...state.friends, { ...person, presence: { status: 'online' }, records: {} }],
        requests: without(state.requests, id),
      });
    },
    async rejectRequest(id) {
      set({ requests: without(state.requests, id) });
    },
    async removeFriend(id) {
      set({ friends: without(state.friends, id) });
    },
    async block(id) {
      set({ friends: without(state.friends, id), requests: without(state.requests, id) });
    },
    async unblock(id) {
      set({ blocked: without(state.blocked, id) });
    },
  };
}
