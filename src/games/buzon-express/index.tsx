import { createCanvasGame } from '@/game-kit';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { BuzonExpressScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 780, height: 640 }, portrait: { width: 470, height: 740 } },
  background: '#cfe3ea',
  font: '\'Special Elite\'',
  gesture: 'swipe',
  voice: { wave: 'square', pitch: 1.2 },
  music: {
    bpm: 132, root: 123.5, scale: [0, 2, 4, 5, 7, 9, 11],
    bass: '0.4.0.4.3.5.3.5.1.4.1.4.0.4.2.4.',
    lead: '7...5.7.9...7...5...4.5.7.......7...5.7.9...9...9.7.5.4.2.......',
    drum: 'x..xx..xx..xx.x.',
  },
  keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'tap' },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new BuzonExpressScene(api, true),
  create: (api) => new BuzonExpressScene(api),
});
