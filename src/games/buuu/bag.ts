import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Taquilla',
  coin: { name: 'entradas', color: '#e33b2e' },
  skinNoun: 'Acomodadores',
  skins: [
    { id: 'rufo', name: 'Rufo', hint: 'Primer día de trabajo', price: 0, colors: ['#c8302a', '#ffd23f'] },
    { id: 'vera', name: 'Vera', hint: 'Se sabe todas las películas', price: 120, colors: ['#3a7ac8', '#ffe0f0'] },
    { id: 'momia', name: 'Momio', hint: 'Entró de figurante en 1932', price: 280, colors: ['#e8dcc0', '#a89878'] },
    { id: 'vampi', name: 'Vampirín', hint: 'Solo trabaja en la última sesión', price: 480, colors: ['#2a2238', '#e33b2e'] },
    { id: 'lobo', name: 'Lobezno Paco', hint: 'Palomitas con doble de todo', price: 800, colors: ['#8a6a4a', '#7ac85a'] },
    { id: 'marciano', name: 'Zrp', hint: 'Vino por las gafas 3D', price: 1200, colors: ['#6ad85a', '#8a5ae0'] },
    { id: 'cubo', name: 'Señor Palomitas', hint: 'Corre por su vida', price: 1800, colors: ['#ffffff', '#e33b2e'] },
    { id: 'estrella', name: 'La Diva', hint: 'Esta alfombra es suya', price: 2800, colors: ['#ffc82e', '#fff3c0'] },
  ],
  upgrades: [
    { id: 'speed', name: 'Zapatos de charol', hint: 'Corres un poco más', prices: [100, 220, 420, 750] },
    { id: 'light', name: 'Pilas nuevas', hint: 'La linterna dura más', prices: [100, 220, 420, 750] },
    { id: 'lives', name: 'Amuleto', hint: 'Un susto más de margen', prices: [400, 1200] },
    { id: 'snack', name: 'Carta del bar', hint: 'Los aperitivos valen más', prices: [90, 200, 400, 700] },
    { id: 'tip', name: 'Pase de socio', hint: 'Más entradas por rollo', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Recoge 80 palomitas', stat: 'corn', goal: 80, reward: 30 },
    { id: 'm2', text: 'Asusta a 3 fantasmas', stat: 'scared', goal: 3, reward: 40 },
    { id: 'm3', text: 'Termina el primer rollo', stat: 'reels', goal: 1, reward: 60 },
    { id: 'm4', text: 'Coge 3 aperitivos', stat: 'snacks', goal: 3, reward: 60 },
    { id: 'm5', text: 'Asusta a 3 con una sola linterna', stat: 'chain', goal: 3, reward: 110, once: true },
    { id: 'm6', text: 'Llega al patio de butacas', stat: 'reel', goal: 2, reward: 70, once: true },
    { id: 'm7', text: 'Llega al sótano', stat: 'reel', goal: 3, reward: 150, once: true },
    { id: 'm8', text: 'Un rollo sin ningún susto', stat: 'clean', goal: 1, reward: 120 },
    { id: 'm9', text: 'Asusta a 4 con una sola linterna', stat: 'chain', goal: 4, reward: 240, once: true },
    { id: 'm10', text: 'Llega al rollo 6', stat: 'reel', goal: 6, reward: 400, once: true },
    { id: 'm11', text: 'Asusta a 200 fantasmas', stat: 'scared', goal: 200, reward: 500 },
    { id: 'm12', text: 'Recoge 10000 palomitas', stat: 'corn', goal: 10_000, reward: 600 },
  ],
};
