import type { PublicProfile, SocialState } from '@/platform/social/types';
import { ApiError } from './errors';
import type { PresenceTracker } from './presence';
import type { Command, Redis } from './redis';
import type { Records, Store, User } from './store';
import { keys } from './store';

const MAX_FRIENDS = 100;
const MAX_PENDING = 50;

const publicProfile = ({ id, name, avatar }: User): PublicProfile => ({ id, name, avatar });
const byName = (a: PublicProfile, b: PublicProfile) => a.name.localeCompare(b.name, 'es');

/** Amistades: siempre recíprocas y siempre con permiso de las dos personas. */
export function createFriends(redis: Redis, store: Store, presence: PresenceTracker) {
  const has = async (key: string, id: string) => (await redis.run(['SISMEMBER', key, id])) === 1;
  const count = async (key: string) => Number(await redis.run(['SCARD', key]));

  /** Retira cualquier solicitud pendiente entre dos personas. */
  const clearRequests = (a: string, b: string): Command[] => [
    ['SREM', keys.requests(a), b], ['SREM', keys.sent(b), a],
    ['SREM', keys.requests(b), a], ['SREM', keys.sent(a), b],
  ];

  async function assertRoom(...ids: string[]) {
    for (const id of ids) {
      if ((await count(keys.friends(id))) >= MAX_FRIENDS) throw new ApiError(409, 'full', `El máximo son ${MAX_FRIENDS} amigos por persona.`);
    }
  }

  async function accept(me: string, other: string) {
    if (!(await has(keys.requests(me), other))) throw new ApiError(404, 'no_request', 'Esa solicitud ya no existe.');
    await assertRoom(me, other);
    // Quien consigue retirar la solicitud es quien crea la amistad: no se puede aceptar dos veces.
    if ((await redis.run(['SREM', keys.requests(me), other])) !== 1) return;
    await redis.multi([...clearRequests(me, other), ['SADD', keys.friends(me), other], ['SADD', keys.friends(other), me]]);
  }

  return {
    async list(me: string): Promise<SocialState> {
      const lists = (await redis.multi(
        [keys.friends(me), keys.requests(me), keys.sent(me), keys.blocked(me)].map((key): Command => ['SMEMBERS', key]),
      )) as string[][];
      const [friends = [], requests = [], sent = [], blocked = []] = lists;
      const people = [...new Set(lists.flat())];
      if (people.length === 0) return { friends: [], requests: [], sent: [], blocked: [] };

      const values = (await redis.run([
        'MGET', ...people.map(keys.user), ...friends.map(keys.records), ...friends.map(keys.seen),
      ])) as (string | null)[];
      const users = new Map(people.flatMap((id, i) => (values[i] ? [[id, JSON.parse(values[i]) as User] as const] : [])));
      const profiles = (ids: string[]) => ids.flatMap((id) => users.get(id) ?? []).map(publicProfile).sort(byName);
      const at = (offset: number, id: string) => values[people.length + offset + friends.indexOf(id)] ?? null;

      return {
        friends: profiles(friends).map((profile) => {
          const seen = at(friends.length, profile.id);
          return {
            ...profile,
            presence: presence.get(profile.id, seen === null ? null : Number(seen)),
            records: JSON.parse(at(0, profile.id) ?? '{}') as Records,
          };
        }),
        requests: profiles(requests),
        sent: profiles(sent),
        blocked: profiles(blocked),
      };
    },

    async request(me: string, code: string) {
      const other = await store.findByCode(code);
      if (!other) throw new ApiError(404, 'unknown_code', 'No hay nadie con ese código. Revísalo.');
      if (other.id === me) throw new ApiError(400, 'self', 'Ese es tu propio código. Pásaselo a alguien.');
      if (await has(keys.friends(me), other.id)) throw new ApiError(409, 'already', `${other.name} ya está en tu lista.`);
      if (await has(keys.blocked(me), other.id)) throw new ApiError(409, 'blocked', `Has bloqueado a ${other.name}. Desbloquéalo antes.`);
      if (await has(keys.requests(me), other.id)) return accept(me, other.id); // los dos lo querían
      await assertRoom(me);
      if ((await count(keys.sent(me))) >= MAX_PENDING) throw new ApiError(429, 'pending', 'Tienes demasiadas solicitudes pendientes. Cancela alguna.');
      // Si te ha bloqueado, la solicitud no le llega, pero no se te dice.
      const blocked = await has(keys.blocked(other.id), me);
      const full = (await count(keys.requests(other.id))) >= MAX_PENDING;
      await redis.multi([
        ['SADD', keys.sent(me), other.id],
        ...(blocked || full ? [] : [['SADD', keys.requests(other.id), me] satisfies Command]),
      ]);
    },

    accept,
    reject: async (me: string, other: string) =>
      void (await redis.multi([['SREM', keys.requests(me), other], ['SREM', keys.sent(other), me]])),
    cancel: async (me: string, other: string) =>
      void (await redis.multi([['SREM', keys.sent(me), other], ['SREM', keys.requests(other), me]])),
    remove: async (me: string, other: string) =>
      void (await redis.multi([['SREM', keys.friends(me), other], ['SREM', keys.friends(other), me]])),

    /** Solo se puede bloquear a quien ya tiene relación contigo. */
    async block(me: string, other: string) {
      if (!(await has(keys.friends(me), other)) && !(await has(keys.requests(me), other))) {
        throw new ApiError(404, 'unknown', 'Esa persona no está en tus listas.');
      }
      await redis.multi([
        ...clearRequests(me, other),
        ['SREM', keys.friends(me), other], ['SREM', keys.friends(other), me],
        ['SADD', keys.blocked(me), other],
      ]);
    },
    unblock: async (me: string, other: string) => void (await redis.run(['SREM', keys.blocked(me), other])),
  };
}
