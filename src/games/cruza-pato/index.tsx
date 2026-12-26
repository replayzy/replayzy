import { createCanvasGame } from '@/game-kit';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { CritterShowcase, CruzaPatoScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 840, height: 660 }, portrait: { width: 440, height: 780 } },
  background: '#ffcd00',
  font: '\'Sigmar One\'',
  gesture: 'swipe',
  voice: { wave: 'square', pitch: 1.4 },
  music: {
    bpm: 142, root: 130.8, scale: [0, 2, 4, 5, 7, 9, 10],
    bass: '0.0.4.0.0.0.4.0.3.3.5.3.4.4.6.4.',
    lead: '4.4...2.4.5.4...3.3...1.3.4.3...4.4...5.7.9.7...6.5.4.2.0.......',
    drum: 'x.x.xxx.x.x.xx.x',
  },
  keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down' },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new CritterShowcase(api),
  create: (api) => new CruzaPatoScene(api),
});
