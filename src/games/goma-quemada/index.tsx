import { createCanvasGame } from '@/game-kit';
import { RaceScene } from './scene';
import { TRACKS } from './tracks';

export default createCanvasGame({
  view: { landscape: { width: 900, height: 600 }, portrait: { width: 600, height: 800 } },
  background: '#1d3a34',
  keys: {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowDown: 'brake', KeyS: 'brake', Space: 'brake',
  },
  touchButtons: [
    { action: 'left', label: 'Girar a la izquierda', icon: 'left', side: 'left' },
    { action: 'brake', label: 'Frenar', icon: 'down', side: 'right' },
    { action: 'right', label: 'Girar a la derecha', icon: 'right', side: 'right' },
  ],
  levels: {
    noun: 'Circuito',
    items: TRACKS.map(({ id, name, hint }) => ({ id, name, hint })),
    unlock: 'all',
    scoring: 'perLevel',
  },
  create: (api) => new RaceScene(api),
});
