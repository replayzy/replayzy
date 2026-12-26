import { describe, expect, it } from 'vitest';
import { createPlayerStore } from './playerStore';
import { cleanName, defaultPlayer, parsePlayer } from './schema';
import type { PlayerStorage } from './storage';

/** Guarda como texto, igual que localStorage. */
function memoryStorage(works = true) {
  let raw: string | null = null;
  const storage: PlayerStorage = {
    load: () => (raw ? parsePlayer(JSON.parse(raw)) : null),
    save: (data) => {
      if (works) raw = JSON.stringify(data);
      return works;
    },
  };
  return storage;
}

describe('datos del jugador', () => {
  it('conserva favoritos, récords y recientes al volver a abrir', () => {
    const storage = memoryStorage();
    const store = createPlayerStore(storage, () => 5);
    store.toggleFavorite('a');
    store.registerPlay('a');
    store.registerPlay('b');
    store.registerPlay('a');
    store.submitScore('a', 'desc', 10);
    const reopened = createPlayerStore(storage).getSnapshot();
    expect(reopened.favorites).toEqual(['a']);
    expect(reopened.recents.map((item) => item.gameId)).toEqual(['a', 'b']);
    expect(reopened.records.a?.main).toEqual({ value: 10, at: 5 });
  });

  it('distingue récords altos y bajos', () => {
    const store = createPlayerStore(memoryStorage());
    expect(store.submitScore('p', 'desc', 10)).toMatchObject({ isRecord: true, previousBest: null });
    expect(store.submitScore('p', 'desc', 9)).toMatchObject({ isRecord: false, best: 10 });
    store.submitScore('t', 'asc', 40, 'x');
    expect(store.submitScore('t', 'asc', 39, 'x')).toMatchObject({ isRecord: true, previousBest: 40 });
    expect(store.submitScore('t', 'asc', Number.NaN, 'x').isRecord).toBe(false);
  });

  it('avisa si no se puede guardar', () => {
    const store = createPlayerStore(memoryStorage(false));
    store.toggleFavorite('a');
    expect(store.isPersisted()).toBe(false);
    expect(store.getSnapshot().favorites).toEqual(['a']);
  });

  it('recupera lo válido de datos corruptos', () => {
    expect(parsePlayer('basura')).toEqual(defaultPlayer());
    const parsed = parsePlayer({
      favorites: ['a', 3, 'a'],
      profile: { name: '  <b>Ana</b>  ', avatar: 'no-existe' },
      records: { a: { main: { value: 'x', at: 1 }, otro: { value: 2, at: 1 } } },
    });
    expect(parsed.favorites).toEqual(['a']);
    expect(parsed.records.a).toEqual({ otro: { value: 2, at: 1 } });
    expect(parsed.profile).toEqual({ name: 'bAna/b', avatar: 'cian' });
  });

  it('limpia nombres', () => {
    expect(cleanName('  Ana \u0000  Mari  ')).toBe('Ana Mari');
    expect(cleanName('x'.repeat(50))).toHaveLength(16);
  });
});
