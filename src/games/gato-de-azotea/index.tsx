import { createCanvasGame } from '@/game-kit';
import { GatoDeAzoteaScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 960, height: 580 }, portrait: { width: 470, height: 760 } },
  background: '#1d1026',
  font: '\'Amarante\'',
  gesture: 'tap',
  voice: { wave: 'triangle', pitch: 1.1 },
  music: {
    bpm: 122, root: 98, scale: [0, 2, 3, 5, 7, 8, 11],
    bass: '0.4.2.4.0.4.2.4.3.5.3.5.4.6.4.6.',
    lead: '7...6.7.9...7...4...5.4.2.......3...2.3.5...4...6...4.2.0.......',
    drum: 'x...x..xx...x.x.',
  },
  keys: { Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', Enter: 'jump' },
  create: (api) => new GatoDeAzoteaScene(api),
});
