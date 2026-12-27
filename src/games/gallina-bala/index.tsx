import { createCanvasGame } from '@/game-kit';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { GallinaBalaScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 900, height: 600 }, portrait: { width: 470, height: 780 } },
  background: '#fbe8c4',
  font: '\'Sancreek\'',
  gesture: 'tap',
  voice: { wave: 'sawtooth', pitch: 1 },
  music: {
    bpm: 152, root: 116.5, scale: [0, 2, 4, 5, 7, 9, 11],
    bass: '0.4.2.4.0.4.2.4.3.5.3.5.4.6.4.6.',
    lead: '4.4.5.4.2...4.4.5.4.7...6.5.4.3.2.4.0...4.3.2.1.0...',
    drum: 'x.x.x.x.x.x.xxxx',
  },
  keys: { Space: 'tap', Enter: 'tap', ArrowUp: 'tap' },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new GallinaBalaScene(api, true),
  create: (api) => new GallinaBalaScene(api),
});
