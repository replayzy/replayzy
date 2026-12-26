import { createCanvasGame } from '@/game-kit';
import { LEVEL_COUNT } from './generator';
import { PrismaliaScene } from './scene';

export default createCanvasGame({
  view: { landscape: { width: 620, height: 620 }, portrait: { width: 460, height: 560 } },
  background: '#0e0b22',
  keys: {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down', Space: 'flip', Enter: 'flip',
  },
  levels: {
    noun: 'Nivel',
    items: Array.from({ length: LEVEL_COUNT }, (_, i) => ({ id: String(i + 1), name: String(i + 1) })),
    unlock: 'sequential',
    scoring: 'stars',
  },
  create: (api) => new PrismaliaScene(api),
});
