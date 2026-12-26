import { createCanvasGame } from '@/game-kit';
import { EcoEstanqueScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 860, height: 580 }, portrait: { width: 470, height: 760 } },
  background: '#12343f',
  font: '\'Kavoon\'',
  gesture: 'tap',
  calm: false,
  voice: { wave: 'sine', pitch: 1 },
  keys: { Digit1: 'n1', Digit2: 'n2', Digit3: 'n3', Digit4: 'n4', Digit5: 'n5' },
  create: (api) => new EcoEstanqueScene(api),
});
