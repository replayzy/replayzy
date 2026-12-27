import { createCanvasGame } from '@/game-kit';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { HuertoAsediadoScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 880, height: 660 }, portrait: { width: 450, height: 780 } },
  background: '#f7ecca',
  font: '\'Slackey\'',
  gesture: 'drag',
  voice: { wave: 'square', pitch: 1 },
  music: {
    bpm: 138, root: 98, scale: [0, 2, 4, 5, 7, 9, 10],
    bass: '0.0.4.4.0.0.4.4.3.3.5.5.4.4.6.6.',
    lead: '4.4.5.4.2.0.2...4.4.5.7.4.......3.3.4.3.1.1.3...4.5.4.2.0.......',
    drum: 'x.xxx.xxx.xxx.xx',
  },
  keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'ok', Enter: 'ok' },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new HuertoAsediadoScene(api, true),
  create: (api) => new HuertoAsediadoScene(api),
});
