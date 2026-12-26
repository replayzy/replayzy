import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { PasoDobleScene } from './scene';

export default createCanvasGame({
  view: { landscape: { width: 780, height: 490 }, portrait: { width: 460, height: 600 } },
  background: '#0e1a2b',
  keys: {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    Space: 'jump', ArrowUp: 'jump', KeyW: 'jump',
  },
  touchButtons: [
    { action: 'left', label: 'Izquierda', icon: 'left', side: 'left' },
    { action: 'right', label: 'Derecha', icon: 'right', side: 'left' },
    { action: 'jump', label: 'Saltar', icon: 'up', side: 'right' },
  ],
  levels: {
    noun: 'Nivel',
    items: LEVELS.map(({ id, name, hint }) => ({ id, name, hint })),
    unlock: 'sequential',
    scoring: 'stars',
  },
  create: (api) => new PasoDobleScene(api),
});
