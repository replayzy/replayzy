import { createCanvasGame } from '@/game-kit';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { LaGranPescaScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 820, height: 660 }, portrait: { width: 440, height: 780 } },
  background: '#f1e3c2',
  font: '\'Trade Winds\'',
  gesture: 'drag',
  voice: { wave: 'triangle', pitch: 0.9 },
  music: {
    bpm: 104, root: 98, scale: [0, 2, 3, 5, 7, 9, 10],
    bass: '0...4.4.0...4.4.3...5.5.4...6.6.',
    lead: '4..5..7...5.4...2..3..4...2.0...3..4..5...4.3...4.6.5.4.2.0.....',
    drum: 'x...x.x.x...x.xx',
  },
  keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump', ArrowDown: 'jump', Enter: 'jump' },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new LaGranPescaScene(api, true),
  create: (api) => new LaGranPescaScene(api),
});
