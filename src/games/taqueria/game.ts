import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'taqueria',
  slug: 'taqueria',
  title: 'Taquería',
  tagline: 'Cien segundos de turno y una cola que da la vuelta.',
  description:
    'Mira el bocadillo, monta el taco con lo que piden y sírvelo antes de que se les acabe la paciencia. Encadena clientes contentos para que las propinas se disparen.',
  category: 'estrategia',
  tags: ['cocina', 'pedidos', 'contrarreloj', 'memoria', 'tacos'],
  publishedAt: '2026-12-26',
  popularity: 84,
  featured: false,
  accent: '#ffc72c',
  world: { paper: '#c4176a', ink: '#ffffff', primary: '#ffc72c', onPrimary: '#3a1330' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Mira qué pide cada cliente.',
    'Toca los ingredientes para montar el taco.',
    'Toca al cliente para servírselo.',
  ],
  controls: {
    desktop: [{ input: 'Clic', action: 'Ingredientes y clientes' }, { input: '1 a 6', action: 'Ingredientes' }, { input: 'Z, X, C', action: 'Servir a cada cliente' }],
    touch: [{ input: 'Toca', action: 'Ingredientes y clientes' }],
  },
  score: { label: 'Pesos', order: 'desc', format: 'points' },
  variants: [
    { id: 'de-memoria', name: 'De memoria', hint: 'Las comandas se borran a los pocos segundos.' },
    { id: 'dia-de-feria', name: 'Día de feria', hint: 'La cola no para ni un momento.' },
  ],
  awards: {
    score: [[120, 'Primer turno'], [260, 'Con todo y salsa'], [450, 'La mejor del barrio']],
    party: 'Taco de oro', daily: 'Cliente de siempre',
  },
});
