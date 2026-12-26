import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { createCode } from '@/platform/code';
import type { Account, ProgressResponse } from '@/platform/account/contract';
import { FRIEND_CODE_LENGTH } from '@/platform/account/contract';
import { defaultPlayer, parsePlayer } from '@/platform/player/schema';
import type { PlayerData } from '@/platform/player/types';
import type { PublicProfile } from '@/platform/social/types';
import type { Command, Redis } from './redis';

/** Cuentas, sesiones y progreso. Aquí están todas las claves de Redis de una persona. */
export const SESSION_SECONDS = 60 * 60 * 24 * 30;

export interface User extends PublicProfile {
  code: string;
  /** Identificador opaco de Google. Es lo único que se guarda de esa cuenta. */
  sub: string;
  createdAt: number;
}

export type Records = Record<string, Record<string, number>>;

const hash = (token: string) => createHash('sha256').update(token).digest('base64url');
const parse = <T>(value: unknown): T | null => (typeof value === 'string' ? (JSON.parse(value) as T) : null);

export const keys = {
  google: (sub: string) => `google:${sub}`,
  user: (id: string) => `user:${id}`,
  code: (code: string) => `code:${code}`,
  session: (token: string) => `session:${hash(token)}`,
  sessions: (id: string) => `sessions:${id}`,
  progress: (id: string) => `progress:${id}`,
  records: (id: string) => `records:${id}`,
  seen: (id: string) => `seen:${id}`,
  friends: (id: string) => `friends:${id}`,
  /** Solicitudes recibidas y enviadas. */
  requests: (id: string) => `requests:${id}`,
  sent: (id: string) => `sent:${id}`,
  blocked: (id: string) => `blocked:${id}`,
};

export const toAccount = (user: User): Account => ({ id: user.id, code: user.code });

/** Solo las marcas: es lo que ven tus amigos. */
const publicRecords = (data: PlayerData): Records =>
  Object.fromEntries(
    Object.entries(data.records).map(([game, boards]) => [
      game,
      Object.fromEntries(Object.entries(boards).map(([board, record]) => [board, record.value])),
    ]),
  );

export function createStore(redis: Redis, now: () => number = Date.now) {
  /** Guardados en cola por persona, para que dos dispositivos a la vez no se pisen. */
  const queues = new Map<string, Promise<unknown>>();
  function inOrder<T>(id: string, task: () => Promise<T>): Promise<T> {
    const next = (queues.get(id) ?? Promise.resolve()).then(task, task);
    const settled = next.catch(() => {});
    queues.set(id, settled);
    void settled.then(() => queues.get(id) === settled && queues.delete(id));
    return next;
  }

  const getUser = async (id: string) => parse<User>(await redis.run(['GET', keys.user(id)]));

  async function reserveCode(id: string): Promise<string> {
    for (;;) {
      const code = createCode(FRIEND_CODE_LENGTH);
      if ((await redis.run(['SET', keys.code(code), id, 'NX'])) === 'OK') return code;
    }
  }

  return {
    getUser,

    /** Busca la cuenta de Google o la crea. Aguanta dos entradas simultáneas. */
    async findOrCreateUser(sub: string): Promise<User> {
      await redis.run(['SET', keys.google(sub), randomUUID(), 'NX']);
      const id = String(await redis.run(['GET', keys.google(sub)]));
      return inOrder(id, async () => {
        const known = await getUser(id);
        if (known) return known;
        const user: User = { id, sub, code: await reserveCode(id), ...defaultPlayer().profile, createdAt: now() };
        await redis.run(['SET', keys.user(id), JSON.stringify(user)]);
        return user;
      });
    },

    async findByCode(code: string): Promise<User | null> {
      const id = await redis.run(['GET', keys.code(code)]);
      return typeof id === 'string' ? getUser(id) : null;
    },

    async createSession(userId: string): Promise<string> {
      const token = randomBytes(32).toString('base64url');
      await redis.multi([
        ['SET', keys.session(token), userId, 'EX', SESSION_SECONDS],
        ['SADD', keys.sessions(userId), keys.session(token)],
      ]);
      return token;
    },

    async getSession(token: string): Promise<User | null> {
      const id = await redis.run(['GET', keys.session(token)]);
      return typeof id === 'string' ? getUser(id) : null;
    },

    async deleteSession(token: string, userId: string) {
      await redis.multi([['DEL', keys.session(token)], ['SREM', keys.sessions(userId), keys.session(token)]]);
    },

    async getProgress(id: string): Promise<ProgressResponse> {
      return parse<ProgressResponse>(await redis.run(['GET', keys.progress(id)])) ?? { rev: 0, data: null };
    },

    /** Guarda si `rev` es la última versión. `null`: otro dispositivo se ha adelantado. */
    saveProgress(id: string, rev: number, raw: unknown): Promise<number | null> {
      return inOrder(id, async () => {
        const current = parse<ProgressResponse>(await redis.run(['GET', keys.progress(id)]))?.rev ?? 0;
        const user = await getUser(id);
        if (!user || current !== rev) return null;
        const data = parsePlayer(raw);
        const next: ProgressResponse = { rev: rev + 1, data };
        await redis.multi([
          ['SET', keys.progress(id), JSON.stringify(next)],
          ['SET', keys.user(id), JSON.stringify({ ...user, ...data.profile })],
          ['SET', keys.records(id), JSON.stringify(publicRecords(data))],
        ]);
        return next.rev;
      });
    },

    markSeen: async (id: string) => void (await redis.run(['SET', keys.seen(id), now()])),

    /** Borra la cuenta y su rastro en las listas de los demás. */
    deleteUser(user: User): Promise<void> {
      const { id } = user;
      return inOrder(id, async () => {
        const lists = await redis.multi(
          [keys.friends(id), keys.requests(id), keys.sent(id), keys.sessions(id)].map((key): Command => ['SMEMBERS', key]),
        );
        const [friends = [], requests = [], sent = [], sessions = []] = lists as string[][];
        await redis.multi([
          ...friends.map((other): Command => ['SREM', keys.friends(other), id]),
          ...requests.map((other): Command => ['SREM', keys.sent(other), id]),
          ...sent.map((other): Command => ['SREM', keys.requests(other), id]),
          ['DEL', ...sessions, keys.google(user.sub), keys.code(user.code), ...(
            [keys.user, keys.sessions, keys.progress, keys.records, keys.seen, keys.friends, keys.requests, keys.sent, keys.blocked]
          ).map((key) => key(id))],
        ]);
      });
    },
  };
}

export type Store = ReturnType<typeof createStore>;
