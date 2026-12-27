import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Mercadillo nocturno',
  coin: { name: 'gotas', color: '#e03a34' },
  skinNoun: 'Mosquitos',
  skins: [
    { id: 'zum', name: 'Zum', hint: 'El zumbido más buscado', price: 0, colors: ['#5a5570', '#b3261e'] },
    { id: 'abeja', name: 'Falsa Abeja', hint: 'Con disfraz nadie sospecha', price: 120, colors: ['#ffc82e', '#2a2620'] },
    { id: 'conde', name: 'Conde Picúleo', hint: 'Duerme de día, claro', price: 280, colors: ['#2a2238', '#c8202e'] },
    { id: 'piloto', name: 'As del Aire', hint: 'Doce noches invicto', price: 480, colors: ['#8a5a34', '#f4ead0'] },
    { id: 'ninja', name: 'Shhh', hint: 'El único que no zumba', price: 800, colors: ['#26304a', '#4ad0ff'] },
    { id: 'punki', name: 'Cresta', hint: 'Zumba en la menor', price: 1200, colors: ['#3a3a44', '#5aff7a'] },
    { id: 'reina', name: 'Doña Trompetilla', hint: 'Solo pica en palacios', price: 1800, colors: ['#c85ac8', '#ffd23f'] },
    { id: 'robot', name: 'Dron-1', hint: 'Se carga por USB', price: 2800, colors: ['#c8d4e0', '#ff5a3a'] },
  ],
  upgrades: [
    { id: 'speed', name: 'Alas finas', hint: 'Vuelas más rápido', prices: [90, 200, 400, 700] },
    { id: 'lives', name: 'Caparazón', hint: 'Una vida más', prices: [400, 1200] },
    { id: 'dash', name: 'Acelerón', hint: 'Se recarga antes', prices: [100, 220, 420, 750] },
    { id: 'nerve', name: 'Sangre fría', hint: 'Más puntos por los pelos', prices: [110, 240, 460, 800] },
    { id: 'straw', name: 'Pajita ancha', hint: 'Más gotas por picotazo', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Pica 6 veces', stat: 'bites', goal: 6, reward: 30 },
    { id: 'm2', text: 'Escapa 5 veces por los pelos', stat: 'near', goal: 5, reward: 40 },
    { id: 'm3', text: 'Termina la primera noche', stat: 'nights', goal: 1, reward: 60 },
    { id: 'm4', text: 'Usa 10 veces el acelerón', stat: 'dashes', goal: 10, reward: 50 },
    { id: 'm5', text: 'Racha de 4 por los pelos', stat: 'combo', goal: 4, reward: 90, once: true },
    { id: 'm6', text: 'Llega al pícnic', stat: 'night', goal: 3, reward: 130, once: true },
    { id: 'm7', text: 'Pica 100 veces', stat: 'bites', goal: 100, reward: 160 },
    { id: 'm8', text: 'Llega al camping', stat: 'night', goal: 4, reward: 200, once: true },
    { id: 'm9', text: 'Noche entera sin un golpe', stat: 'clean', goal: 1, reward: 120 },
    { id: 'm10', text: 'Llega a la noche 6', stat: 'night', goal: 6, reward: 400, once: true },
    { id: 'm11', text: 'Escapa 300 veces por los pelos', stat: 'near', goal: 300, reward: 500 },
    { id: 'm12', text: 'Pica 1000 veces', stat: 'bites', goal: 1000, reward: 600 },
  ],
};
