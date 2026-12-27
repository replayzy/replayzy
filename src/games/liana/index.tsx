import { createCanvasGame } from '@/game-kit';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { LianaScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 900, height: 600 }, portrait: { width: 470, height: 760 } },
  background: '#123f38',
  font: '\'Caesar Dressing\'',
  gesture: 'tap',
  voice: { wave: 'triangle', pitch: 0.9 },
  music: {
    bpm: 112, root: 98, scale: [0, 2, 3, 5, 7, 9, 10],
    bass: '0..0..3.4..4..2.0..0..5.3..2..1.',
    lead: '4...6.7.9...7.6.4.......2...3.4.6...4.3.2.......',
    drum: 'x.xx.xx.x.xx.xx.',
  },
  keys: { Space: 'jump', Enter: 'jump', ArrowUp: 'jump' },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new LianaScene(api, true),
  create: (api) => new LianaScene(api),
});
