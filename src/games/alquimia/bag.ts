import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Botica',
  coin: { name: 'gotas', color: '#7ad8c0' },
  skinNoun: 'Ayudantes',
  skins: [
    { id: 'sapo', name: 'Croqueto', hint: 'Lo prueba todo sin preguntar', price: 0, colors: ['#7ac85a', '#ffe27a'] },
    { id: 'raton', name: 'Migas', hint: 'Cabe dentro de un matraz', price: 120, colors: ['#b0a8b8', '#ff9ab0'] },
    { id: 'gato', name: 'Hollín', hint: 'Solo tira las cosas a veces', price: 280, colors: ['#3a3440', '#ffe04a'] },
    { id: 'buho', name: 'Doctora Uh', hint: 'Lee las recetas al revés', price: 480, colors: ['#a8764a', '#ffe8c0'] },
    { id: 'zorro', name: 'Canela', hint: 'Mide a ojo y acierta', price: 800, colors: ['#ff8a3a', '#ffffff'] },
    { id: 'dragon', name: 'Chispas', hint: 'Calienta los calderos', price: 1200, colors: ['#e8505a', '#ffc82e'] },
    { id: 'fantasma', name: 'Señor Vapor', hint: 'Una receta que salió regular', price: 1800, colors: ['#e8f4ff', '#a8c0ff'] },
    { id: 'gorgola', name: 'Pedro de Oro', hint: 'Era de plomo', price: 2800, colors: ['#ffc82e', '#fff3c0'] },
  ],
  upgrades: [
    { id: 'hint', name: 'Libro de notas', hint: 'Una pista más por receta', prices: [120, 280, 560] },
    { id: 'spare', name: 'Matraz de repuesto', hint: 'El primero no te quita estrella', prices: [900] },
    { id: 'speed', name: 'Buen pulso', hint: 'Viertes más deprisa', prices: [80, 180, 360] },
    { id: 'coin', name: 'Clientela fiel', hint: 'Más gotas por receta', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Completa 3 recetas', stat: 'recipes', goal: 3, reward: 30 },
    { id: 'm2', text: 'Llena 15 matraces puros', stat: 'pure', goal: 15, reward: 40 },
    { id: 'm3', text: 'Tres estrellas en 3 recetas', stat: 'perfect', goal: 3, reward: 60 },
    { id: 'm4', text: 'Cuatro matraces seguidos sin vertidos de sobra', stat: 'chain', goal: 4, reward: 80, once: true },
    { id: 'm5', text: 'Llega al invernadero', stat: 'room', goal: 2, reward: 100, once: true },
    { id: 'm6', text: 'Descubre 40 líquidos ocultos', stat: 'found', goal: 40, reward: 100 },
    { id: 'm7', text: 'Termina 5 recetas sin deshacer', stat: 'firm', goal: 5, reward: 120 },
    { id: 'm8', text: 'Llega al observatorio', stat: 'room', goal: 3, reward: 200, once: true },
    { id: 'm9', text: 'Tres estrellas en 20 recetas', stat: 'perfect', goal: 20, reward: 350 },
    { id: 'm10', text: 'Llega a la torre', stat: 'room', goal: 4, reward: 300, once: true },
    { id: 'm11', text: 'Consigue la Piedra filosofal', stat: 'stone', goal: 1, reward: 600 },
    { id: 'm12', text: 'Llena 400 matraces puros', stat: 'pure', goal: 400, reward: 500 },
  ],
};
