import { createCanvasGame } from '@/game-kit';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { HondoScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 920, height: 600 }, portrait: { width: 470, height: 740 } },
  background: '#08171c',
  look: 'studio',
  font: "'Barlow Condensed'",
  gesture: 'tap',
  voice: { wave: 'sine', pitch: 0.7 },
  music: {
    bpm: 84, root: 82.4, scale: [0, 2, 3, 7, 9],
    bass: '0.......3.......2.......1.......',
    lead: '4...5...7.......3...4...2.......6...5...4.......2...1...0.......',
    drum: 'x.......x...x...',
  },
  keys: { Space: 'up', ArrowUp: 'up', KeyW: 'up', Enter: 'up' },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new HondoScene(api, true),
  create: (api) => new HondoScene(api),
});
