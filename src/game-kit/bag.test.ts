import { describe, expect, it } from 'vitest';
import { activeMissions, buyUpgrade, ownsSkin, payRun, readBag, takeSkin, upgradeLevel, wornSkin } from './bag';
import type { BagConfig } from './bag';

const BAG: BagConfig = {
  title: 'Tienda', coin: { name: 'monedas', color: '#fff' }, skinNoun: 'Gatos',
  skins: [{ id: 'a', name: 'A', price: 0, colors: ['#fff', '#000'] }, { id: 'b', name: 'B', price: 50, colors: ['#fff', '#000'] }],
  upgrades: [{ id: 'x', name: 'X', hint: '', prices: [10, 20] }],
  missions: [{ id: 'm1', text: '', stat: 'n', goal: 10, reward: 5 }, { id: 'm2', text: '', stat: 'n', goal: 8, reward: 7, once: true }],
};

describe('bolsa', () => {
  it('aguanta datos rotos', () => {
    expect(readBag({ coins: -4, skins: 'x', upgrades: { x: 'mucho' }, done: [3] })).toEqual({ coins: 0, upgrades: { x: 0 }, skins: [], skin: '', counts: {}, done: [] });
  });
  it('no fía', () => {
    const poor = readBag({ coins: 5 });
    expect(buyUpgrade(BAG, poor, 'x')).toBeNull();
    expect(takeSkin(BAG, poor, 'b')).toBeNull();
  });
  it('cobra una vez y se para al máximo', () => {
    let bag = readBag({ coins: 100 });
    bag = buyUpgrade(BAG, bag, 'x')!;
    bag = buyUpgrade(BAG, bag, 'x')!;
    expect([bag.coins, upgradeLevel(BAG, bag, 'x'), buyUpgrade(BAG, bag, 'x')]).toEqual([70, 2, null]);
    bag = takeSkin(BAG, bag, 'b')!;
    bag = takeSkin(BAG, takeSkin(BAG, bag, 'a')!, 'b')!;
    expect([bag.coins, wornSkin(BAG, bag), ownsSkin(bag, BAG.skins[1]!)]).toEqual([20, 'b', true]);
  });
  it('no deja puesto un aspecto que no se tiene', () => {
    expect(wornSkin(BAG, readBag({ skin: 'b' }))).toBe('a');
  });
  it('las misiones suman entre partidas, salvo las de una sola', () => {
    const first = payRun(BAG, readBag({}), 3, { n: 6 });
    expect(first.bag.coins).toBe(3);
    const second = payRun(BAG, first.bag, 0, { n: 6 });
    expect(second.bag.coins).toBe(8);
    expect(activeMissions(BAG, second.bag).map(({ id }) => id)).toEqual(['m2']);
  });
});
