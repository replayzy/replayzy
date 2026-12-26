import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'pulpo-dj',
  slug: 'pulpo-dj',
  title: 'Pulpo DJ',
  tagline: 'Pincha burbujas al ritmo del arrecife.',
  description:
    'El club más profundo del océano necesita DJ. Toca cada carril cuando la burbuja llegue a su aro: las notas las pones tú, y si aciertas seguidas la pista se vuelve loca.',
  category: 'arcade',
  tags: ['ritmo', 'música', 'pulpo', 'neón', 'reflejos'],
  publishedAt: '2026-12-26',
  popularity: 86,
  featured: true,
  accent: '#ff3d8b',
  world: { paper: '#0b0f2e', ink: '#eef1ff', primary: '#ff3d8b', onPrimary: '#0b0f2e' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Las burbujas bajan por cuatro carriles.',
    'Toca el carril cuando lleguen al aro.',
    'Aciertos seguidos multiplican los puntos.',
  ],
  controls: {
    desktop: [{ input: 'D F J K', action: 'Un carril cada tecla' }, { input: 'Clic', action: 'Tocar un carril' }],
    touch: [{ input: 'Toca el carril', action: 'Pinchar la burbuja' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'sesion-loca', name: 'Sesión loca', hint: 'El doble de burbujas.' },
    { id: 'oido-fino', name: 'Oído fino', hint: 'Hay que clavarla, y puntúa el doble.' },
  ],
  awards: {
    score: [[800, 'Telonero'], [4000, 'Residente del arrecife'], [12000, 'Cabeza de cartel']],
    party: 'La pista es tuya', daily: 'Sesión diaria',
  },
});
