import { createCanvasGame } from '@/game-kit';
import { TaqueriaScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 820, height: 640 }, portrait: { width: 450, height: 790 } },
  background: '#c4176a',
  font: '\'Ribeye\'',
  gesture: 'tap',
  voice: { wave: 'square', pitch: 1.1 },
  music: {
    bpm: 144, root: 130.8, scale: [0, 2, 4, 5, 7, 9, 11],
    bass: '0.4.4.0.4.4.4.1.1.4.1.1.0.4.4.4.',
    lead: '4.4.4...5.4.3.4.2.......3.3.3...4.3.2.3.4.......7.5.4.2.0.......',
    drum: 'x.xxx.xxx.xxx.x.',
  },
  keys: { Digit1: 'f1', Digit2: 'f2', Digit3: 'f3', Digit4: 'f4', Digit5: 'f5', Digit6: 'f6', KeyZ: 'g1', KeyX: 'g2', KeyC: 'g3', Backspace: 'toss', KeyV: 'toss' },
  create: (api) => new TaqueriaScene(api),
});
