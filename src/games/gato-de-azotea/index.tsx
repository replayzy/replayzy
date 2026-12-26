import { createCanvasGame } from '@/game-kit';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { CatShowcase, GatoDeAzoteaScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 960, height: 580 }, portrait: { width: 470, height: 760 } },
  background: '#1d1026',
  font: '\'Amarante\'',
  gesture: 'swipe',
  voice: { wave: 'triangle', pitch: 1.1 },
  music: {
    bpm: 122, root: 98, scale: [0, 2, 3, 5, 7, 8, 11],
    bass: '0.4.2.4.0.4.2.4.3.5.3.5.4.6.4.6.',
    lead: '7...6.7.9...7...4...5.4.2.......3...2.3.5...4...6...4.2.0.......',
    drum: 'x...x..xx...x.x.',
  },
  keys: {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down',
  },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new CatShowcase(api),
  create: (api) => new GatoDeAzoteaScene(api),
});
