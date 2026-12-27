import { createCanvasGame } from '@/game-kit';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { CortaRolloScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 840, height: 600 }, portrait: { width: 480, height: 760 } },
  background: '#f1dfba',
  font: '\'Dela Gothic One\'',
  gesture: 'swipe',
  voice: { wave: 'triangle', pitch: 1.2 },
  music: {
    bpm: 112, root: 146.8, scale: [0, 2, 5, 7, 9],
    bass: '0.0.....3.3.....2.2.....0.0.....',
    lead: '4...5.7...5.4...2...4.5...4.2...0...2.4...5.4...2...0...2.......',
    drum: 'x...x.x.x...x.x.',
  },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new CortaRolloScene(api, true),
  create: (api) => new CortaRolloScene(api),
});
