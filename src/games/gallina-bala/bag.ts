import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'El carromato',
  coin: { name: 'entradas', color: '#ff9a8a' },
  skinNoun: 'Artistas',
  skins: [
    { id: 'gallina', name: 'Turuleta', hint: 'La gallina bala original', price: 0, colors: ['#ffffff', '#e8392f'] },
    { id: 'gallo', name: 'Don Quiquiriquí', hint: 'Despierta a todo el pueblo', price: 120, colors: ['#c8642a', '#2f8a5a'] },
    { id: 'pato', name: 'Pato Pascual', hint: 'Flota si hace falta', price: 280, colors: ['#3f9a5a', '#ffb81f'] },
    { id: 'buho', name: 'Profesora Uh', hint: 'Ha calculado el ángulo', price: 480, colors: ['#9a6a4a', '#ffe0a0'] },
    { id: 'flamenco', name: 'Rosalinda', hint: 'Vuela a la pata coja', price: 800, colors: ['#ff8ab0', '#ffffff'] },
    { id: 'pavo', name: 'Pavo Real', hint: 'Se lo tiene creído', price: 1200, colors: ['#2f6fd8', '#3fd8a0'] },
    { id: 'cohete', name: 'Pollo Cohete', hint: 'Trampa, pero con casco', price: 1800, colors: ['#d8dde8', '#ff5a2e'] },
    { id: 'fenix', name: 'Fénix', hint: 'Siempre vuelve a la pista', price: 2800, colors: ['#ff7a1f', '#ffe04a'] },
  ],
  upgrades: [
    { id: 'cannon', name: 'Más pólvora', hint: 'El cañón empuja más fuerte', prices: [80, 160, 300, 520, 850, 1300, 1900] },
    { id: 'wings', name: 'Alas fuertes', hint: 'Un aleteo más por vuelo', prices: [120, 280, 550, 950, 1500] },
    { id: 'belly', name: 'Barriga de goma', hint: 'Botas mucho mejor', prices: [100, 220, 420, 750, 1200] },
    { id: 'air', name: 'Pluma lisa', hint: 'El aire te frena menos', prices: [90, 200, 400, 700] },
    { id: 'luck', name: 'Buena estrella', hint: 'Más ayudas y menos fardos', prices: [150, 340, 650, 1100] },
  ],
  missions: [
    { id: 'm1', text: 'Llega a 100 metros', stat: 'metres', goal: 100, reward: 30, once: true },
    { id: 'm2', text: 'Revienta 8 globos', stat: 'balloons', goal: 8, reward: 40 },
    { id: 'm3', text: 'Rebota en 5 camas elásticas', stat: 'nets', goal: 5, reward: 50 },
    { id: 'm4', text: 'Sube a 30 metros de altura', stat: 'height', goal: 30, reward: 60, once: true },
    { id: 'm5', text: 'Clava la potencia 3 veces', stat: 'perfect', goal: 3, reward: 80 },
    { id: 'm6', text: 'Llega a 300 metros', stat: 'metres', goal: 300, reward: 120, once: true },
    { id: 'm7', text: 'Viaja en 3 platillos', stat: 'ufos', goal: 3, reward: 150 },
    { id: 'm8', text: 'Junta 150 estrellas', stat: 'stars', goal: 150, reward: 160 },
    { id: 'm9', text: 'Llega a 700 metros', stat: 'metres', goal: 700, reward: 300, once: true },
    { id: 'm10', text: 'Sube a 90 metros de altura', stat: 'height', goal: 90, reward: 300, once: true },
    { id: 'm11', text: 'Revienta 120 globos', stat: 'balloons', goal: 120, reward: 350 },
    { id: 'm12', text: 'Llega a 1500 metros', stat: 'metres', goal: 1500, reward: 700, once: true },
  ],
};
