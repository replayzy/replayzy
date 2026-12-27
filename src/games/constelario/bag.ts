import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Observatorio',
  coin: { name: 'cometas', color: '#8ad8ff' },
  skinNoun: 'Astrónomos',
  skins: [
    { id: 'liron', name: 'Duermevela', hint: 'Solo se despierta de noche', price: 0, colors: ['#c89a6a', '#5a7ae0'] },
    { id: 'buho', name: 'Profesor Plumón', hint: 'No necesita telescopio, pero presume', price: 120, colors: ['#a8764a', '#e8c04a'] },
    { id: 'gato', name: 'Eclipse', hint: 'Persigue estrellas fugaces', price: 280, colors: ['#3a3458', '#c88aff'] },
    { id: 'erizo', name: 'Púlsar', hint: 'Pincha los globos sonda', price: 480, colors: ['#8a6a54', '#ff8a5a'] },
    { id: 'marciano', name: 'Zib', hint: 'Ha venido de visita', price: 800, colors: ['#7ae08a', '#ff7ab8'] },
    { id: 'robot', name: 'Sonda 7', hint: 'Fotografía lo que dibujas', price: 1200, colors: ['#d8e0f0', '#ff6a4a'] },
    { id: 'luna', name: 'Lunita', hint: 'Mengua si no la miras', price: 1800, colors: ['#fff0b0', '#5a6ad8'] },
    { id: 'estrella', name: 'Polar', hint: 'Siempre sabe dónde está el norte', price: 2800, colors: ['#ffc82e', '#ffffff'] },
  ],
  upgrades: [
    { id: 'hint', name: 'Carta estelar', hint: 'Una pista más por lámina', prices: [120, 280, 560] },
    { id: 'undo', name: 'Goma suave', hint: 'Borras más sin perder estrellas', prices: [100, 240, 480] },
    { id: 'trail', name: 'Polvo de cometa', hint: 'Tu trazo deja más destellos', prices: [150, 400] },
    { id: 'coin', name: 'Mecenas', hint: 'Más cometas por lámina', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Termina 3 láminas', stat: 'sheets', goal: 3, reward: 30 },
    { id: 'm2', text: 'Traza 40 líneas', stat: 'lines', goal: 40, reward: 40 },
    { id: 'm3', text: 'Tres estrellas en 3 láminas', stat: 'perfect', goal: 3, reward: 60 },
    { id: 'm4', text: 'Llena 40 cristales', stat: 'glass', goal: 40, reward: 70 },
    { id: 'm5', text: 'Llega al cielo del mar', stat: 'sky', goal: 2, reward: 100, once: true },
    { id: 'm6', text: 'Termina 5 láminas sin borrar', stat: 'firm', goal: 5, reward: 120 },
    { id: 'm7', text: 'Termina 5 láminas sin pistas', stat: 'alone', goal: 5, reward: 100 },
    { id: 'm8', text: 'Llega al cielo del desierto', stat: 'sky', goal: 3, reward: 200, once: true },
    { id: 'm9', text: 'Termina una lámina con niebla', stat: 'fog', goal: 1, reward: 150 },
    { id: 'm10', text: 'Llega al cielo del norte', stat: 'sky', goal: 4, reward: 300, once: true },
    { id: 'm11', text: 'Tres estrellas en 25 láminas', stat: 'perfect', goal: 25, reward: 450 },
    { id: 'm12', text: 'Traza 1500 líneas', stat: 'lines', goal: 1500, reward: 600 },
  ],
};
