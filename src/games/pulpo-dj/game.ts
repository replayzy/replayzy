import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'pulpo-dj',
  slug: 'pulpo-dj',
  title: 'Pulpo DJ',
  tagline: 'Pincha burbujas al ritmo del arrecife.',
  description:
    'El club más profundo del océano necesita DJ. Toca las burbujas al ritmo, mantén las largas, esquiva las medusas y desata la fiebre para que el público pierda la cabeza. Seis temas en 3D, cada uno más rápido que el anterior, y la melodía la tocas tú.',
  category: 'arcade',
  tags: ['ritmo', 'música', 'pulpo', 'neón', '3d'],
  publishedAt: '2026-12-26',
  popularity: 93,
  accent: '#ff3d8b',
  world: { paper: '#0b0f2e', ink: '#eef1ff', primary: '#ff3d8b', onPrimary: '#0b0f2e' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Las burbujas bajan por cuatro carriles: tócalas cuando lleguen al aro.',
    'Las que tienen cola se mantienen pulsadas; las medusas, ni tocarlas.',
    'Llena la fiebre y suéltala para puntuar doble.',
  ],
  controls: {
    desktop: [{ input: 'D F J K', action: 'Un carril cada tecla' }, { input: 'Clic', action: 'Tocar un carril' }, { input: 'Espacio', action: 'Desatar la fiebre' }],
    touch: [{ input: 'Toca el carril', action: 'Pinchar la burbuja' }, { input: 'Botón', action: 'Desatar la fiebre' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[800, 'Telonero'], [6000, 'Residente del arrecife'], [25000, 'Cabeza de cartel']],
    party: 'La pista es tuya', daily: 'Sesión diaria',
  },
});
