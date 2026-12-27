import { createCanvasGame } from '@/game-kit';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { LluviaDeCroquetasScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 860, height: 620 }, portrait: { width: 440, height: 760 } },
  background: '#ffd21f',
  font: '\'Bangers\'',
  gesture: 'drag',
  voice: { wave: 'square', pitch: 1.3 },
  music: {
    bpm: 156, root: 116.5, scale: [0, 2, 4, 5, 7, 9, 11],
    bass: '0.4.0.4.5.4.5.4.3.5.3.5.4.6.4.6.',
    lead: '4.5.4.2.4.5.7...9.8.7.5.7.......5.6.5.3.5.6.8...7.6.5.4.2.......',
    drum: 'x.xxx.x.x.xxx.xx',
  },
  keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new LluviaDeCroquetasScene(api, true),
  create: (api) => new LluviaDeCroquetasScene(api),
});
