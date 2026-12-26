import { createCanvasGame } from '@/game-kit';
import { PulpoDjScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 620, height: 640 }, portrait: { width: 460, height: 760 } },
  background: '#0b0f2e',
  font: '\'Tilt Neon\'',
  gesture: 'tap',
  voice: { wave: 'sine', pitch: 1 },
  keys: { KeyD: 'a', KeyF: 'b', KeyJ: 'c', KeyK: 'd', ArrowLeft: 'a', ArrowDown: 'b', ArrowUp: 'c', ArrowRight: 'd' },
  create: (api) => new PulpoDjScene(api),
});
