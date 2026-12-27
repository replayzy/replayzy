import { describe, expect, it } from 'vitest';
import { createRng } from '@/game-kit/math';
import { advise, Shop, SIZE } from './shop';

function play(seed: number, smart: boolean) {
  const rng = createRng(seed);
  const shop = new Shop(createRng(seed + 100));
  for (let i = 0; i < 4000 && !shop.over; i++) {
    const ready = shop.dolls.find((doll) => doll.level === shop.order);
    if (smart && ready) {
      shop.deliver(ready.x, ready.y);
      continue;
    }
    const way = smart ? advise(shop) : ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const)[Math.floor(rng() * 4)]!;
    if (way && shop.slide(...way)) continue;
    if (shop.canMove()) continue;
    const small = shop.dolls.toSorted((a, b) => a.level - b.level)[0]!;
    if (!shop.saw(small.x, small.y)) break;
  }
  return shop;
}
const middle = (list: number[]) => list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)]!;

describe('matrioska', () => {
  it('dos iguales se guardan una dentro de otra', () => {
    const shop = new Shop(createRng(1));
    shop.dolls = [{ id: 1, level: 2, x: 0, y: 0 }, { id: 2, level: 2, x: 3, y: 0 }];
    expect(shop.slide(-1, 0)).toBe(true);
    expect(shop.find(0, 0)?.level).toBe(3);
    expect(shop.score).toBe(8);
    expect(shop.dolls).toHaveLength(2);
  });
  it('las cajas no dejan pasar y se abren juntando al lado', () => {
    const shop = new Shop(createRng(1));
    shop.crates = [{ x: 1, y: 0, hits: 1 }];
    shop.dolls = [{ id: 1, level: 1, x: 2, y: 0 }, { id: 2, level: 1, x: 3, y: 0 }];
    shop.slide(-1, 0);
    expect(shop.find(2, 0)?.level).toBe(2);
    expect(shop.crates).toHaveLength(0);
  });
  it('se sirve solo la muñeca que piden y se puede deshacer un mal movimiento', () => {
    const shop = new Shop(createRng(1));
    shop.dolls = [{ id: 1, level: 3, x: 0, y: 0 }, { id: 2, level: 1, x: 1, y: 0 }];
    expect(shop.deliver(1, 0)).toBe(false);
    expect(shop.deliver(0, 0)).toBe(true);
    expect(shop.served).toBe(1);
    const before = JSON.stringify(shop.dolls);
    expect(shop.slide(0, 1) || shop.slide(1, 0)).toBe(true);
    expect(shop.undo()).toBe(true);
    expect(JSON.stringify(shop.dolls)).toBe(before);
  });
  it('nunca hay dos cosas en la misma casilla', () => {
    const shop = play(4, true);
    const cells = [...shop.dolls, ...shop.crates].map(({ x, y }) => y * SIZE + x);
    expect(new Set(cells).size).toBe(cells.length);
  });
  it('quien piensa llega mucho más lejos que quien desliza al tuntún', () => {
    const smart = [1, 2, 3, 4, 5, 6, 7].map((seed) => play(seed, true));
    const silly = [1, 2, 3, 4, 5, 6, 7].map((seed) => play(seed, false).score);
    expect(middle(smart.map(({ score }) => score))).toBeGreaterThan(middle(silly) * 3);
    expect(middle(smart.map(({ served }) => served))).toBeGreaterThan(6);
    expect(smart.some(({ over }) => over)).toBe(true);
  });
});
