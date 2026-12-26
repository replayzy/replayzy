import { createCanvasGame } from '@/game-kit';
import { CabezaAbajoScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 920, height: 580 }, portrait: { width: 470, height: 720 } },
  background: '#160c22',
  font: '\'Griffy\'',
  gesture: 'tap',
  voice: { wave: 'triangle', pitch: 0.8 },
  music: {
    bpm: 132, root: 82.4, scale: [0, 2, 3, 5, 7, 8, 11],
    bass: '0.4.0.4.0.4.0.4.5.3.5.3.4.6.4.1.',
    lead: '7.6.7...4.......5.4.5...3.......2.3.4.6.7.9.7.6.7...............',
    drum: 'x.xxx.xxx.xxx.xx',
  },
  keys: { Space: 'flip', ArrowUp: 'flip', ArrowDown: 'flip', Enter: 'flip' },
  create: (api) => new CabezaAbajoScene(api),
});
