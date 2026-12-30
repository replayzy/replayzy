import { createCanvasGame } from '@/game-kit';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { TorrePasteleraScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 760, height: 620 }, portrait: { width: 460, height: 740 } },
  background: '#191310',
  look: 'studio',
  font: "'Barlow Condensed'",
  gesture: 'tap',
  voice: { wave: 'triangle', pitch: 1.1 },
  music: {
    bpm: 104, root: 130.8, scale: [0, 2, 4, 5, 7, 9, 11],
    bass: '0...4...3...4...0...5...3.4.0...',
    lead: '4.2.4...7.5.4...5.3.5...4.......4.2.4...7.8.9...7.5.4.3.2.......',
  },
  keys: { Space: 'tap', Enter: 'tap', ArrowDown: 'tap' },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new TorrePasteleraScene(api, true),
  create: (api) => new TorrePasteleraScene(api),
});
