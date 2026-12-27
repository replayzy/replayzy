import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Taller de muñecas',
  coin: { name: 'botones', color: '#f6c445' },
  skinNoun: 'Colecciones',
  skins: [
    { id: 'clasica', name: 'Clásicas', hint: 'Pañuelo, flor y mofletes', price: 0, colors: ['#e8553d', '#f6c445'] },
    { id: 'gatas', name: 'Gatunas', hint: 'Maúllan bajito', price: 120, colors: ['#ef8f3b', '#fff3d6'] },
    { id: 'pinguinas', name: 'Pingüinas', hint: 'Dentro hace fresquito', price: 280, colors: ['#1d2f6f', '#ffffff'] },
    { id: 'conejas', name: 'Conejitas', hint: 'Siempre hay una más', price: 480, colors: ['#f0a0b8', '#ffffff'] },
    { id: 'setas', name: 'Setas', hint: 'Con sombrero de lunares', price: 800, colors: ['#e8404a', '#ffffff'] },
    { id: 'robots', name: 'Robóticas', hint: 'Se abren con un clic', price: 1200, colors: ['#8a9ab0', '#4ae0ff'] },
    { id: 'brujas', name: 'Brujitas', hint: 'Cada una con su hechizo', price: 1800, colors: ['#5a3a94', '#8ae04a'] },
    { id: 'zarinas', name: 'Zarinas', hint: 'Doce coronas de oro', price: 2800, colors: ['#ffd23f', '#d93a6a'] },
  ],
  upgrades: [
    { id: 'saw', name: 'Sierra afilada', hint: 'Empiezas con una sierra más', prices: [200, 550] },
    { id: 'undo', name: 'Buena memoria', hint: 'Empiezas con un deshacer más', prices: [120, 320, 640] },
    { id: 'pine', name: 'Madera noble', hint: 'Salen más muñecas del número 2', prices: [180, 420, 900] },
    { id: 'tip', name: 'Propinas', hint: 'Cada encargo da más puntos', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Junta 40 parejas', stat: 'merges', goal: 40, reward: 40 },
    { id: 'm2', text: 'Sirve 3 encargos', stat: 'served', goal: 3, reward: 50 },
    { id: 'm3', text: 'Abre 3 cajas', stat: 'crates', goal: 3, reward: 60 },
    { id: 'm4', text: 'Consigue la muñeca 6', stat: 'biggest', goal: 6, reward: 70, once: true },
    { id: 'm5', text: 'Sirve 8 encargos en una partida', stat: 'streak', goal: 8, reward: 120, once: true },
    { id: 'm6', text: 'Consigue la muñeca 8', stat: 'biggest', goal: 8, reward: 200, once: true },
    { id: 'm7', text: 'Junta 500 parejas', stat: 'merges', goal: 500, reward: 200 },
    { id: 'm8', text: 'Llega al palacio', stat: 'streak', goal: 18, reward: 300, once: true },
    { id: 'm9', text: 'Sirve 60 encargos', stat: 'served', goal: 60, reward: 300 },
    { id: 'm10', text: 'Consigue la muñeca 10', stat: 'biggest', goal: 10, reward: 500, once: true },
    { id: 'm11', text: 'Abre 60 cajas', stat: 'crates', goal: 60, reward: 300 },
    { id: 'm12', text: 'Consigue la última muñeca', stat: 'biggest', goal: 12, reward: 1500, once: true },
  ],
};
