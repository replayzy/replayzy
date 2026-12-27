import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Mochila de Mapi',
  coin: { name: 'postales', color: '#f0b84a' },
  skinNoun: 'Trajes',
  skins: [
    { id: 'capucha', name: 'Capucha', hint: 'Para pasar desapercibida', price: 0, colors: ['#8a92a8', '#e8504a'] },
    { id: 'boina', name: 'Artista', hint: 'Entiende mucho de cuadros', price: 120, colors: ['#9a8a80', '#2a6ab0'] },
    { id: 'momia', name: 'Momia', hint: 'Nadie sospecha en Egipto', price: 280, colors: ['#c8b898', '#fff4dc'] },
    { id: 'dino', name: 'Dinosauria', hint: 'Rugido incluido', price: 480, colors: ['#9ab0a0', '#5ab84a'] },
    { id: 'buzo', name: 'Buceadora', hint: 'Directa al acuario', price: 800, colors: ['#7aa0c0', '#ffc83a'] },
    { id: 'cometa', name: 'Astronauta', hint: 'Pasos sin gravedad', price: 1200, colors: ['#b0a8d8', '#f4f8ff'] },
    { id: 'espia', name: 'Espía', hint: 'Esmoquin y pajarita', price: 1800, colors: ['#7a7a90', '#2a2438'] },
    { id: 'joya', name: 'Joya de la corona', hint: 'La pieza más valiosa', price: 2800, colors: ['#ffd76a', '#b03ab8'] },
  ],
  upgrades: [
    { id: 'heart', name: 'Buena excusa', hint: 'Te perdonan una pillada más', prices: [220, 560] },
    { id: 'hint', name: 'Plano del museo', hint: 'Una pista más en cada sala', prices: [150, 380, 800] },
    { id: 'slack', name: 'Pies ligeros', hint: 'Más turnos de margen para las estrellas', prices: [140, 320, 640] },
    { id: 'coin', name: 'Tienda de recuerdos', hint: 'Más postales por sala', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Sal de 2 salas', stat: 'wins', goal: 2, reward: 40 },
    { id: 'm2', text: 'Haz 5 fotos', stat: 'photos', goal: 5, reward: 50 },
    { id: 'm3', text: 'Sal sin que te pillen', stat: 'ghost', goal: 1, reward: 60 },
    { id: 'm4', text: 'Completa la sala de Retratos', stat: 'wing', goal: 6, reward: 110, once: true },
    { id: 'm5', text: 'Escóndete 8 veces en una planta', stat: 'hides', goal: 8, reward: 100 },
    { id: 'm6', text: 'Completa Egipto', stat: 'wing', goal: 12, reward: 170, once: true },
    { id: 'm7', text: 'Abre 4 puertas con llave', stat: 'keys', goal: 4, reward: 150 },
    { id: 'm8', text: 'Completa los Dinosaurios', stat: 'wing', goal: 18, reward: 220, once: true },
    { id: 'm9', text: 'Sal de 10 salas sin que te pillen', stat: 'ghost', goal: 10, reward: 280 },
    { id: 'm10', text: 'Completa el Espacio', stat: 'wing', goal: 24, reward: 300, once: true },
    { id: 'm11', text: 'Completa el Océano', stat: 'wing', goal: 30, reward: 380, once: true },
    { id: 'm12', text: 'Fotografía el museo entero', stat: 'wing', goal: 36, reward: 700, once: true },
  ],
};
