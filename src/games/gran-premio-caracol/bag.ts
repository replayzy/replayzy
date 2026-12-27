import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Taller de conchas',
  coin: { name: 'fresitas', color: '#ff5a6a' },
  skinNoun: 'Conchas',
  skins: [
    { id: 'rayada', name: 'Clásica', hint: 'La espiral de siempre', price: 0, colors: ['#ff7a3a', '#fff0d0'] },
    { id: 'fresa', name: 'Fresa', hint: 'Con hojas y pepitas', price: 120, colors: ['#f0405a', '#ffe88a'] },
    { id: 'pelota', name: 'De playa', hint: 'Bota un poquito', price: 280, colors: ['#3aa8f0', '#ffffff'] },
    { id: 'casa', name: 'Con tejado', hint: 'Chimenea y buzón', price: 480, colors: ['#f0c04a', '#d84a3a'] },
    { id: 'rosquilla', name: 'Rosquilla', hint: 'Glaseada y muy rápida', price: 800, colors: ['#ff9ad8', '#8a5a3a'] },
    { id: 'cohete', name: 'Cohete', hint: 'Para caracoles con prisa', price: 1200, colors: ['#e8eef8', '#ff4a4a'] },
    { id: 'planeta', name: 'Planeta', hint: 'Lleva sus propios anillos', price: 1800, colors: ['#8a5af0', '#ffd23f'] },
    { id: 'trofeo', name: 'Trofeo', hint: 'La concha del Gran Premio', price: 2800, colors: ['#ffcc2a', '#ffffff'] },
  ],
  upgrades: [
    { id: 'speed', name: 'Baba de carreras', hint: 'Velocidad de crucero más alta', prices: [150, 340, 680, 1150] },
    { id: 'pull', name: 'Cuello elástico', hint: 'Los estirones empujan más', prices: [140, 320, 640] },
    { id: 'luck', name: 'Trébol', hint: 'Mejores ayudas en las cajas', prices: [260, 640] },
    { id: 'coin', name: 'Patrocinador', hint: 'Más fresitas por carrera', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Termina 2 carreras', stat: 'races', goal: 2, reward: 40 },
    { id: 'm2', text: 'Clava 10 estirones perfectos', stat: 'perfect', goal: 10, reward: 60 },
    { id: 'm3', text: 'Gana una carrera', stat: 'gold', goal: 1, reward: 70 },
    { id: 'm4', text: 'Completa el huerto', stat: 'garden', goal: 4, reward: 110, once: true },
    { id: 'm5', text: 'Usa 8 ayudas', stat: 'items', goal: 8, reward: 100 },
    { id: 'm6', text: 'Completa el fresal', stat: 'garden', goal: 8, reward: 170, once: true },
    { id: 'm7', text: 'Salta 12 hojas', stat: 'jumps', goal: 12, reward: 140 },
    { id: 'm8', text: 'Completa la playa', stat: 'garden', goal: 12, reward: 220, once: true },
    { id: 'm9', text: 'Gana 8 carreras', stat: 'gold', goal: 8, reward: 260 },
    { id: 'm10', text: 'Completa el otoño', stat: 'garden', goal: 16, reward: 300, once: true },
    { id: 'm11', text: 'Completa la nevada', stat: 'garden', goal: 20, reward: 380, once: true },
    { id: 'm12', text: 'Sube al podio del Gran Premio', stat: 'garden', goal: 24, reward: 700, once: true },
  ],
};
