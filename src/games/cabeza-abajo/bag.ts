import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'El armario',
  coin: { name: 'caramelos', color: '#b6e34a' },
  skinNoun: 'Disfraces',
  skins: [
    { id: 'murci', name: 'Murci', hint: 'Volar le da vértigo', price: 0, colors: ['#a478e8', '#ffb3c7'] },
    { id: 'calabaza', name: 'Calabacín', hint: 'Rueda, rebota y sonríe', price: 150, colors: ['#ff8a2a', '#3f8f4a'] },
    { id: 'gato', name: 'Tizne', hint: 'Siempre cae de pie, o de cabeza', price: 350, colors: ['#2a2633', '#ffd23e'] },
    { id: 'momia', name: 'Rollito', hint: 'No le queda ni un metro de papel', price: 650, colors: ['#f0e6d0', '#5fd0c0'] },
    { id: 'fantasma', name: 'Sábana', hint: 'Trabaja de incógnito', price: 1000, colors: ['#ffffff', '#8fb8ff'] },
    { id: 'conde', name: 'El Conde', hint: 'La casa era suya', price: 1500, colors: ['#e5262b', '#1c1722'] },
    { id: 'robot', name: 'Tornillo', hint: 'Con imanes en los pies', price: 2300, colors: ['#9fb4c8', '#28d7ff'] },
    { id: 'dragon', name: 'Chispa', hint: 'Enciende todas las velas', price: 4000, colors: ['#3fc46a', '#ffc72c'] },
  ],
  upgrades: [
    { id: 'magnet', name: 'Imán goloso', hint: 'Los caramelos vienen a ti', prices: [80, 180, 360, 650, 1100] },
    { id: 'bag', name: 'Bolsa grande', hint: 'Más caramelos al terminar', prices: [100, 220, 420, 800, 1300] },
    { id: 'shield', name: 'Amuleto', hint: 'Aguantas un golpe más por noche', prices: [200, 500, 1000] },
    { id: 'air', name: 'Voltereta', hint: 'Una vuelta extra en el aire', prices: [900] },
  ],
  missions: [
    { id: 'm1', text: 'Junta 25 caramelos', stat: 'candy', goal: 25, reward: 30 },
    { id: 'm2', text: 'Da 60 vueltas', stat: 'flips', goal: 60, reward: 40 },
    { id: 'm3', text: 'Sal de la mansión 3 noches', stat: 'wins', goal: 3, reward: 60 },
    { id: 'm4', text: 'Encuentra 3 caramelos gigantes', stat: 'giants', goal: 3, reward: 80 },
    { id: 'm5', text: 'Una noche sin ningún susto', stat: 'clean', goal: 1, reward: 100 },
    { id: 'm6', text: 'Escapa de Morado', stat: 'chases', goal: 1, reward: 120 },
    { id: 'm7', text: 'Rebota en 15 espejos', stat: 'mirrors', goal: 15, reward: 120 },
    { id: 'm8', text: 'Abre una reja con su llave', stat: 'keys', goal: 1, reward: 100 },
    { id: 'm9', text: 'Tres estrellas en 3 noches', stat: 'perfect', goal: 3, reward: 180 },
    { id: 'm10', text: 'Rompe 40 estantes', stat: 'cracks', goal: 40, reward: 150 },
    { id: 'm11', text: 'Junta 400 caramelos', stat: 'candy', goal: 400, reward: 300 },
    { id: 'm12', text: 'Escapa de Morado sin un susto', stat: 'cool', goal: 1, reward: 350 },
    { id: 'm13', text: 'Encuentra 20 gigantes', stat: 'giants', goal: 20, reward: 400 },
    { id: 'm14', text: 'Termina la última carrera', stat: 'last', goal: 1, reward: 700 },
  ],
};
