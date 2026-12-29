import type { BagConfig } from '@/game-kit';
import type { Paint } from './view/jets';

/** Los seis aviones del escuadrón Cierzo. Vuelan igual: cambia el aparato y la pintura. */
export const PAINTS: Record<string, Paint> = {
  vencejo: { base: '#5d6b75', second: '#46525c', accent: '#d98a1f', pattern: 0 },
  alcaudon: { base: '#8a7552', second: '#5b4a33', accent: '#d8d2c0', pattern: 1, rough: 0.55 },
  cernicalo: { base: '#c9c8c2', second: '#a3261a', accent: '#1b2430', pattern: 2, rough: 0.3 },
  milano: { base: '#3e5a66', second: '#25363f', accent: '#cfd6d2', pattern: 3 },
  azabache: { base: '#16181b', second: '#1f2226', accent: '#8c1f1a', pattern: 4, rough: 0.5 },
  quebrantahuesos: { base: '#7a4a2c', second: '#c2b59a', accent: '#1d1f22', pattern: 4 },
};
/** Escuadrón Grajo. */
export const FOES: Record<string, Paint> = {
  grajo: { base: '#2b2d30', second: '#3a3d40', accent: '#b3261c', pattern: 1 },
  as: { base: '#4a1512', second: '#17181a', accent: '#d9c79a', pattern: 2 },
  buitre: { base: '#3d4246', second: '#6a6f70', accent: '#b3261c', pattern: 4 },
  dron: { base: '#a9aaa4', second: '#8c8e8a', accent: '#b3261c', pattern: 4 },
};

export const BAG: BagConfig = {
  title: 'El hangar',
  coin: { name: 'alas', color: '#d98a1f' },
  skinNoun: 'Aviones',
  skins: [
    { id: 'vencejo', name: 'Vencejo', hint: 'Ala delta y un motor. El de diario.', price: 0, colors: ['#5d6b75', '#d98a1f'] },
    { id: 'alcaudon', name: 'Alcaudón', hint: 'Dos motores y camuflaje de secano', price: 200, colors: ['#8a7552', '#5b4a33'] },
    { id: 'cernicalo', name: 'Cernícalo', hint: 'El ligero de las exhibiciones', price: 450, colors: ['#c9c8c2', '#a3261a'] },
    { id: 'milano', name: 'Milano', hint: 'Alas hacia delante', price: 900, colors: ['#3e5a66', '#25363f'] },
    { id: 'azabache', name: 'Azabache', hint: 'Facetado, negro y callado', price: 1600, colors: ['#16181b', '#8c1f1a'] },
    { id: 'quebrantahuesos', name: 'Quebrantahuesos', hint: 'El más grande de la base', price: 2600, colors: ['#7a4a2c', '#c2b59a'] },
  ],
  upgrades: [
    { id: 'engine', name: 'Motor', hint: 'Más velocidad y poscombustión más larga', prices: [100, 220, 420, 750, 1200] },
    { id: 'wings', name: 'Alas', hint: 'Viras más cerrado', prices: [100, 220, 420, 750, 1200] },
    { id: 'gun', name: 'Cañón', hint: 'Cada impacto hace más daño', prices: [120, 260, 480, 800, 1300] },
    { id: 'missiles', name: 'Misiles', hint: 'Se recargan antes', prices: [120, 280, 520, 900, 1400] },
    { id: 'armor', name: 'Blindaje', hint: 'Aguantas más impactos', prices: [100, 240, 460, 800, 1300] },
  ],
  missions: [
    { id: 'm1', text: 'Derriba 5 aviones', stat: 'kills', goal: 5, reward: 40 },
    { id: 'm2', text: 'Completa una misión', stat: 'wins', goal: 1, reward: 50 },
    { id: 'm3', text: 'Esquiva 3 misiles', stat: 'dodged', goal: 3, reward: 60 },
    { id: 'm4', text: 'Derriba 3 aviones con el cañón', stat: 'gunKills', goal: 3, reward: 70 },
    { id: 'm5', text: 'Vuela 60 segundos a ras de suelo', stat: 'low', goal: 60, reward: 80 },
    { id: 'm6', text: 'Destruye 6 objetivos en tierra o mar', stat: 'sites', goal: 6, reward: 100 },
    { id: 'm7', text: 'Consigue tres estrellas en una misión', stat: 'perfect', goal: 1, reward: 120 },
    { id: 'm8', text: 'Derriba 25 aviones', stat: 'kills', goal: 25, reward: 180 },
    { id: 'm9', text: 'Termina una misión sin un rasguño', stat: 'clean', goal: 1, reward: 220, once: true },
    { id: 'm10', text: 'Derriba a un as de los Grajos', stat: 'aces', goal: 1, reward: 220 },
    { id: 'm11', text: 'Vuela 40 segundos entre edificios', stat: 'streets', goal: 40, reward: 250 },
    { id: 'm12', text: 'Derriba 100 aviones', stat: 'kills', goal: 100, reward: 600 },
  ],
};
