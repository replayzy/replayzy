import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { MicelioScene } from './scene';

export default createCanvasGame({
  view: { landscape: { width: 1010, height: 640 }, portrait: { width: 580, height: 1040 } },
  background: '#0c1a1c',
  levels: {
    noun: 'Nivel',
    items: LEVELS.map(({ id, hint }) => ({ id, name: id, hint })),
    unlock: 'sequential',
    scoring: 'stars',
  },
  create: (api) => new MicelioScene(api),
});
