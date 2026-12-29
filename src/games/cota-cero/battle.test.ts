import { describe, expect, it } from 'vitest';
import { createRng } from '@/game-kit';
import { Battle } from './battle';
import { LEVELS } from './levels';
import { autopilot } from './pilot';

const DT = 1 / 60;
const fly = (id: string, seed: number, pilot: (battle: Battle) => void, most = 420) => {
  const battle = new Battle(createRng(seed), LEVELS.find((level) => level.id === id)!);
  while (!battle.over && battle.time < most) {
    pilot(battle);
    battle.step(DT);
    battle.events = [];
  }
  return battle;
};

describe('Cota Cero', () => {
  it.each(LEVELS.map(({ id }) => id))('la misión %s se puede ganar', (id) => {
    const runs = [1, 2, 3, 4].map((seed) => fly(id, seed, autopilot()));
    if (process.env.SHOW) process.stdout.write(`${id}: ${runs.map((b) => `${b.over ?? 'sin fin'} ${Math.round(b.time)}s casco ${Math.round(b.me.hull)} ★${b.stars} quedan ${b.left} oleada ${b.wave}`).join(' | ')}\n`);
    expect(runs.filter(({ over }) => over === 'won').length).toBeGreaterThan(0);
  }, 60_000);

  it.each(LEVELS.map(({ id }) => id))('la misión %s no se gana sin tocar los mandos', (id) => {
    const battle = fly(id, 1, () => {}, 240);
    if (process.env.SHOW) process.stdout.write(`parado ${id}: ${battle.over ?? 'sin fin'} ${Math.round(battle.time)}s\n`);
    expect(battle.over).not.toBe('won');
  }, 60_000);

  it('la misma semilla da la misma batalla', () => {
    const [a, b] = [fly('2', 9, autopilot(), 30), fly('2', 9, autopilot(), 30)];
    expect([a.me.x, a.me.y, a.me.z, a.left]).toEqual([b.me.x, b.me.y, b.me.z, b.left]);
  });
});
