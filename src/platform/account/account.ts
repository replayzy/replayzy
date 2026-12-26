import { useEffect, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router';
import { getGameById, getGameBySlug } from '../registry/registry';
import { playerStore } from '../player/usePlayer';
import { ACCOUNTS_ENABLED, api, RequestError } from './api';
import type { Account, MeResponse } from './contract';
import { createProgressSync } from './progressSync';
import type { SyncMark, SyncMarkStorage } from './progressSync';

export type AccountState =
  | { status: 'idle' | 'loading' | 'waking' | 'signedOut' }
  | { status: 'signedIn'; user: Account };

const KEY = 'replayzy:sync';
const RETRY_MS = 5000;
const BEAT_MS = 60_000;

const marks: SyncMarkStorage = {
  read() {
    try {
      const mark = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<SyncMark> | null;
      return mark && typeof mark.userId === 'string' && typeof mark.rev === 'number' ? { userId: mark.userId, rev: mark.rev, dirty: mark.dirty === true } : null;
    } catch {
      return null;
    }
  },
  write(mark) {
    try {
      if (mark) localStorage.setItem(KEY, JSON.stringify(mark));
      else localStorage.removeItem(KEY);
    } catch {
      // Sin almacenamiento no hay nada que sincronizar en la próxima visita.
    }
  },
};

const sync = createProgressSync({
  player: playerStore, marks, request: api, orderOf: (id) => getGameById(id)?.score.order ?? 'desc',
});

let state: AccountState = { status: 'idle' };
let retry: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const set = (next: AccountState) => {
  state = next;
  listeners.forEach((listener) => listener());
};

/** Pregunta quién eres. El servidor gratuito puede tardar un minuto en despertar: se insiste. */
async function connect() {
  clearTimeout(retry);
  if (state.status === 'idle') set({ status: 'loading' });
  try {
    const { user } = await api<MeResponse>('GET', '/me');
    if (user) await sync.start(user.id);
    set(user ? { status: 'signedIn', user } : { status: 'signedOut' });
  } catch (error) {
    if (error instanceof RequestError && error.status === 401) set({ status: 'signedOut' });
    else {
      set({ status: 'waking' });
      retry = setTimeout(() => void connect(), RETRY_MS);
    }
  }
}

export const account = {
  getSnapshot: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  /** La sesión ha caducado: el progreso se queda y se subirá al volver a entrar. */
  expired() {
    sync.pause();
    set({ status: 'signedOut' });
  },
  async signOut() {
    await sync.flush();
    await api('POST', '/auth/logout');
    sync.stop({ wipe: true });
    set({ status: 'signedOut' });
  },
  async deleteAccount() {
    await api('DELETE', '/me');
    sync.stop({ wipe: false });
    set({ status: 'signedOut' });
  },
};

const idle: AccountState = { status: 'idle' };
export const useAccount = () => useSyncExternalStore(account.subscribe, account.getSnapshot, () => idle);

/** Conecta la cuenta con la vida de la página. Se usa una sola vez, en `App`. */
export function useAccountLifecycle() {
  const { pathname } = useLocation();
  const { status } = useAccount();
  const signedIn = status === 'signedIn';
  const gameId = (pathname.startsWith('/games/') && getGameBySlug(pathname.split('/')[2] ?? '')?.id) || null;
  const social = pathname.startsWith('/friends') || pathname.startsWith('/profile');

  // Quien no tiene cuenta no despierta al servidor salvo en Friends y en su perfil.
  useEffect(() => {
    if (ACCOUNTS_ENABLED && state.status === 'idle' && (social || marks.read())) void connect();
  }, [social]);

  useEffect(() => {
    if (!signedIn) return;
    const beat = () => {
      if (document.visibilityState !== 'visible') return;
      api('POST', '/presence', { gameId }).catch((error: unknown) => {
        if (error instanceof RequestError && error.status === 401) account.expired();
      });
    };
    const visibility = () => {
      if (document.visibilityState === 'hidden') sync.flush(true).catch(() => {});
      else beat();
    };
    beat();
    const timer = setInterval(beat, BEAT_MS);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [signedIn, gameId]);
}
