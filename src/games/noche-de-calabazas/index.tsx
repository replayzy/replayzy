import { createCanvasGame } from '@/game-kit';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { KidShowcase, NocheDeCalabazasScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 900, height: 640 }, portrait: { width: 450, height: 780 } },
  background: '#33204a',
  font: '\'Frijole\'',
  gesture: 'drag',
  voice: { wave: 'sawtooth', pitch: 0.9 },
  music: {
    bpm: 140, root: 87.3, scale: [0, 2, 3, 5, 7, 8, 11],
    bass: '0.0.4.0.0.0.4.0.5.5.3.5.4.4.6.4.',
    lead: '4.....5.4.2.3...2.....3.2.0.....4.....5.7.8.7...6.4.6.8.7.......',
    drum: 'x.xxx.x.x.xxx.xx',
  },
  keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'tap', Enter: 'tap' },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new KidShowcase(api),
  create: (api) => new NocheDeCalabazasScene(api),
});
