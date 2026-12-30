import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Taller de muñecas',
  coin: { name: 'botones', color: '#c49c54' },
  skinNoun: 'Colecciones',
  skins: [
    { id: 'clasica', name: 'Mercado', hint: 'Pañuelo, delantal y rosas', price: 0, colors: ['#a03426', '#c4943c'] },
    { id: 'gatas', name: 'Pirograbado', hint: 'La madera a la vista, dibujada a fuego', price: 120, colors: ['#b48450', '#40240f'] },
    { id: 'pinguinas', name: 'Porcelana', hint: 'Blanco y azul cobalto', price: 280, colors: ['#dcdcd6', '#1c3464'] },
    { id: 'conejas', name: 'Tiza', hint: 'Colores gastados por el sol', price: 480, colors: ['#c8a89c', '#a4ac94'] },
    { id: 'setas', name: 'Jojlomá', hint: 'Negro, rojo y oro', price: 800, colors: ['#961a14', '#c8983c'] },
    { id: 'robots', name: 'Estaño', hint: 'Grabadas a buril', price: 1200, colors: ['#a4a8ac', '#54585c'] },
    { id: 'brujas', name: 'Noche de invierno', hint: 'Tinta azul y plata', price: 1800, colors: ['#182238', '#b0bac4'] },
    { id: 'zarinas', name: 'Pan de oro', hint: 'Doce piezas de vitrina', price: 2800, colors: ['#d8a848', '#841e2c'] },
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
