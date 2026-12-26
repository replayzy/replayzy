import { beforeEach, describe, expect, it } from 'vitest';
import { createPlayerStore } from '../player/playerStore';
import { defaultPlayer } from '../player/schema';
import type { PlayerData } from '../player/types';
import { RequestError } from './api';
import type { api } from './api';
import type { ProgressRequest, ProgressResponse } from './contract';
import { mergePlayers } from './merge';
import { createProgressSync } from './progressSync';
import type { SyncMark } from './progressSync';

const orderOf = (id: string) => (id === 'race' ? 'asc' : 'desc');
const player = (patch: Partial<PlayerData>): PlayerData => ({ ...defaultPlayer(), ...patch });

it('mezclar conserva lo mejor de cada dispositivo', () => {
  const a = player({
    favorites: ['x'], plays: { x: 3 },
    records: { race: { t: { value: 30, at: 1 } }, x: { main: { value: 5, at: 1 } } },
    saves: { x: { stars: { 1: 3, 2: 1 }, data: { m: 'a' } } },
  });
  const b = player({
    profile: { name: 'Ana', avatar: 'sol' }, favorites: ['y', 'x'], plays: { x: 2, y: 1 },
    records: { race: { t: { value: 28, at: 2 } }, x: { main: { value: 9, at: 2 } } },
    saves: { x: { stars: { 2: 2, 3: 1 }, data: { m: 'b', n: 'b' } } },
  });
  const merged = mergePlayers(a, b, orderOf);
  expect(merged).toMatchObject({
    profile: { name: 'Ana' }, favorites: ['x', 'y'], plays: { x: 3, y: 1 },
    records: { race: { t: { value: 28 } }, x: { main: { value: 9 } } },
    saves: { x: { stars: { 1: 3, 2: 2, 3: 1 }, data: { m: 'a', n: 'b' } } },
  });
});

describe('sincronización', () => {
  let cloud: Record<string, ProgressResponse>;
  let session: string;
  let online: boolean;
  beforeEach(() => {
    cloud = {};
    session = 'ana';
    online = true;
  });
  const request = (async (method: string, _path: string, body?: ProgressRequest) => {
    if (!online) throw new RequestError(0, 'sin conexión');
    const current = cloud[session] ?? { rev: 0, data: null };
    if (method === 'GET') return structuredClone(current);
    if (body!.rev !== current.rev) throw new RequestError(409, 'antiguo');
    cloud[session] = { rev: current.rev + 1, data: structuredClone(body!.data) };
    return { rev: current.rev + 1 };
  }) as typeof api;

  function device() {
    let mark: SyncMark | null = null;
    const store = createPlayerStore({ load: () => null, save: () => true });
    const sync = createProgressSync({
      player: store, request, orderOf, delay: 60_000,
      marks: { read: () => mark, write: (next) => (mark = next) },
    });
    return { store, sync };
  }

  it('lo jugado sin cuenta sube al entrar y baja en otro dispositivo', async () => {
    const [pc, phone] = [device(), device()];
    pc.store.submitScore('x', 'desc', 10);
    await pc.sync.start('ana');
    phone.store.toggleFavorite('y');
    await phone.sync.start('ana');
    expect(phone.store.getSnapshot()).toMatchObject({ favorites: ['y'], records: { x: { main: { value: 10 } } } });
    expect(cloud.ana?.data?.favorites).toEqual(['y']);
  });

  it('dos dispositivos a la vez no pierden nada', async () => {
    const [pc, phone] = [device(), device()];
    await pc.sync.start('ana');
    await phone.sync.start('ana');
    pc.store.submitScore('x', 'desc', 10);
    phone.store.submitScore('y', 'desc', 20);
    await pc.sync.flush();
    await phone.sync.flush();
    expect(cloud.ana?.data?.records).toMatchObject({ x: { main: { value: 10 } }, y: { main: { value: 20 } } });
  });

  it('un favorito quitado no resucita y lo hecho sin conexión sube después', async () => {
    const pc = device();
    pc.store.toggleFavorite('y');
    await pc.sync.start('ana');
    online = false;
    pc.store.toggleFavorite('y');
    await expect(pc.sync.flush()).rejects.toThrow('sin conexión');
    online = true;
    await pc.sync.start('ana');
    expect(cloud.ana?.data?.favorites).toEqual([]);
  });

  it('no mezcla el progreso de dos personas en el mismo navegador', async () => {
    const pc = device();
    pc.store.submitScore('x', 'desc', 10);
    await pc.sync.start('ana');
    pc.sync.pause(); // la sesión de Ana caduca y entra Leo
    session = 'leo';
    await pc.sync.start('leo');
    expect(pc.store.getSnapshot().records).toEqual({});
    pc.sync.stop({ wipe: true });
    expect(pc.store.getSnapshot()).toEqual(defaultPlayer());
  });
});
