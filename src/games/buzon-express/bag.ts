import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Taquilla',
  coin: { name: 'sellos', color: '#e8574a' },
  skinNoun: 'Carteros',
  skins: [
    { id: 'paloma', name: 'Paloma', hint: 'Tercera generación de mensajeras', price: 0, colors: ['#b8c4d8', '#3a62a8'] },
    { id: 'pelicano', name: 'Buche', hint: 'Lleva el correo en el pico', price: 120, colors: ['#ffffff', '#ffa02e'] },
    { id: 'perro', name: 'Firulais', hint: 'Antes perseguía carteros', price: 280, colors: ['#d8a060', '#8a5a34'] },
    { id: 'tortuga', name: 'Urgencias', hint: 'Llega siempre. Algún día', price: 480, colors: ['#7ac86a', '#8a6a3a'] },
    { id: 'pinguino', name: 'Correo Aéreo', hint: 'Lo del avión es mentira', price: 800, colors: ['#2a3450', '#ffffff'] },
    { id: 'ciguena', name: 'Doña Cigüeña', hint: 'Ya no hace otros repartos', price: 1200, colors: ['#ffffff', '#e8403a'] },
    { id: 'robot', name: 'Fax', hint: 'Hace ruido al recibir', price: 1800, colors: ['#8ad8e0', '#e8574a'] },
    { id: 'fenix', name: 'Lacre', hint: 'Sus cartas llegan templadas', price: 2800, colors: ['#ff7a2a', '#ffd23f'] },
  ],
  upgrades: [
    { id: 'fuel', name: 'Café para el chófer', hint: 'El camión espera más', prices: [100, 220, 420, 750] },
    { id: 'glass', name: 'Lupa', hint: 'Un fallo gratis por ruta', prices: [500] },
    { id: 'help', name: 'Bolsa grande', hint: 'Tu cartero ayuda con más cartas', prices: [140, 320, 640] },
    { id: 'coin', name: 'Coleccionista', hint: 'Más sellos por turno', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Clasifica 40 cartas', stat: 'sorted', goal: 40, reward: 30 },
    { id: 'm2', text: 'Encadena 15 aciertos', stat: 'streak', goal: 15, reward: 40, once: true },
    { id: 'm3', text: 'Tira 5 folletos a la papelera', stat: 'junk', goal: 5, reward: 50 },
    { id: 'm4', text: 'Entrega 8 urgentes a tiempo', stat: 'urgent', goal: 8, reward: 80 },
    { id: 'm5', text: 'Llega al puerto', stat: 'place', goal: 2, reward: 80, once: true },
    { id: 'm6', text: 'Pide ayuda a tu cartero 5 veces', stat: 'help', goal: 5, reward: 110 },
    { id: 'm7', text: 'Encadena 50 aciertos', stat: 'streak', goal: 50, reward: 180, once: true },
    { id: 'm8', text: 'Limpia 20 sellos con barro', stat: 'clean', goal: 20, reward: 150 },
    { id: 'm9', text: 'Llega al pueblo de montaña', stat: 'place', goal: 3, reward: 200, once: true },
    { id: 'm10', text: 'Clasifica 150 cartas en un turno', stat: 'shift', goal: 150, reward: 350, once: true },
    { id: 'm11', text: 'Llega a la estación lunar', stat: 'place', goal: 5, reward: 500, once: true },
    { id: 'm12', text: 'Clasifica 4000 cartas', stat: 'sorted', goal: 4000, reward: 600 },
  ],
};
