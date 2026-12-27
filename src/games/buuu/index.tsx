import { createCanvasGame } from '@/game-kit';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { BuuuScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 800, height: 760 }, portrait: { width: 440, height: 680 } },
  background: '#0e0d0b',
  font: '\'Creepster\'',
  gesture: 'swipe',
  voice: { wave: 'sawtooth', pitch: 0.8 },
  music: {
    bpm: 136, root: 82.4, scale: [0, 1, 3, 5, 7, 8, 11],
    bass: '0.3.0.3.0.3.0.3.4.6.4.6.4.6.4.6.',
    lead: '7...7.6.5...4...3...3.4.5.......7...8.7.6...4...5.4.3.1.0.......',
    drum: 'x.xxx.xxx.xxx.xx',
  },
  keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new BuuuScene(api, true),
  create: (api) => new BuuuScene(api),
});
