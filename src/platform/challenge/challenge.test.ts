import { expect, it } from 'vitest';
import { getGameBySlug } from '../registry/registry';
import { challengePath, parseChallenge } from './challenge';

const race = getGameBySlug('goma-quemada')!;
const orbit = getGameBySlug('ultima-orbita')!;
const read = (path: string, game = race) => parseChallenge(new URL(path, 'http://x').searchParams, game);

it('un reto sobrevive al viaje por la URL', () => {
  const challenge = { score: 31.42, board: 'herradura', from: 'Ana & Leo' };
  expect(read(challengePath(race, challenge))).toEqual(challenge);
  const simple = { score: 20, board: 'main', from: 'Ana' };
  expect(read(challengePath(orbit, simple), orbit)).toEqual(simple);
});

it.each(['?reto=abc', '?reto=-5&tabla=herradura', '?reto=0&tabla=herradura', '?reto=30', '?reto=30&tabla=__proto__', '?reto=1e99&tabla=herradura', ''])(
  'ignora el enlace manipulado %s',
  (query) => expect(read(query)).toBeNull(),
);
