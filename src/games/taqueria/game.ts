import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'taqueria',
  slug: 'taqueria',
  title: 'Taquería',
  tagline: 'Tu puesto, tu plancha y una cola que da la vuelta.',
  description:
    'Lleva tu propio puesto de tacos en 3D: quince días en el barrio, la playa y la feria. Vigila la plancha, monta lo que pide cada cliente y sirve antes de que se cansen: abuelas, mariachis, luchadores y una crítica muy seria.',
  category: 'estrategia',
  tags: ['cocina', 'pedidos', 'restaurante', '3d', 'tacos'],
  publishedAt: '2026-12-26',
  popularity: 96,
  accent: '#a8342c',
  world: { paper: '#1c1815', ink: '#f4ecdc', primary: '#e0ac44', onPrimary: '#1c1815' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Pon una tortilla y carne en la plancha.',
    'Añade lo que pone en su comanda.',
    'Toca el taco terminado para servirlo.',
  ],
  controls: {
    desktop: [{ input: 'Clic', action: 'Todo: ingredientes, plancha y tacos' }, { input: '1 a 9', action: 'Ingredientes' }, { input: 'Q W E', action: 'Servir cada taco' }, { input: 'A S D', action: 'Coger de la plancha' }, { input: 'Z X', action: 'Bebidas' }],
    touch: [{ input: 'Toca', action: 'Ingredientes, plancha y tacos' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[5, 'Primer turno'], [22, 'Con todo y salsa'], [45, 'La mejor del barrio']],
    party: 'Taco de oro', daily: 'Cliente de siempre',
  },
});
