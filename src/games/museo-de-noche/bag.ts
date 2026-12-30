import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Mochila de Mapi',
  coin: { name: 'postales', color: '#d8ac58' },
  skinNoun: 'Trajes',
  skins: [
    { id: 'capucha', name: 'Capucha', hint: 'Para pasar desapercibida', price: 0, colors: ['#7c2c28', '#2c3440'] },
    { id: 'boina', name: 'Artista', hint: 'Entiende mucho de cuadros', price: 120, colors: ['#28344c', '#a83428'] },
    { id: 'momia', name: 'Restauradora', hint: 'Nadie pregunta a quien lleva bata', price: 280, colors: ['#dcd8cc', '#7c98a8'] },
    { id: 'dino', name: 'Paleontóloga', hint: 'Lleva siempre el cepillo encima', price: 480, colors: ['#6c6438', '#b0a47c'] },
    { id: 'buzo', name: 'Buceadora', hint: 'Directa al acuario', price: 800, colors: ['#1c2830', '#d8a424'] },
    { id: 'cometa', name: 'Astronauta', hint: 'Pasos sin gravedad', price: 1200, colors: ['#c8ccd0', '#38404c'] },
    { id: 'espia', name: 'Espía', hint: 'Esmoquin y pajarita', price: 1800, colors: ['#1c1c22', '#e8e4dc'] },
    { id: 'joya', name: 'Joya de la corona', hint: 'La pieza más valiosa', price: 2800, colors: ['#5c1c4c', '#d8b050'] },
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
