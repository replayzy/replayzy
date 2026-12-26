import { createCanvasGame } from '@/game-kit';
import { HondoScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 920, height: 600 }, portrait: { width: 470, height: 740 } },
  background: '#031a2b',
  font: '\'Baumans\'',
  gesture: 'tap',
  voice: { wave: 'sine', pitch: 0.7 },
  music: {
    bpm: 84, root: 82.4, scale: [0, 2, 3, 7, 9],
    bass: '0.......3.......2.......1.......',
    lead: '4...5...7.......3...4...2.......6...5...4.......2...1...0.......',
    drum: 'x.......x...x...',
  },
  keys: { Space: 'up', ArrowUp: 'up', KeyW: 'up', Enter: 'up' },
  create: (api) => new HondoScene(api),
});
