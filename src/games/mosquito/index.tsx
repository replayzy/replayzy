import { createCanvasGame } from '@/game-kit';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { MosquitoScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 900, height: 640 }, portrait: { width: 450, height: 780 } },
  background: '#ece2c9',
  font: '\'Ultra\'',
  gesture: 'drag',
  voice: { wave: 'sawtooth', pitch: 2 },
  music: {
    bpm: 168, root: 98, scale: [0, 2, 4, 5, 7, 9, 11],
    bass: '0.4.2.4.0.4.2.4.3.5.4.5.4.6.5.6.',
    lead: '7.6.7.8.9.8.7.6.5...4...........4.3.4.5.7.5.4.3.2...0...........',
    drum: 'x.x.x.x.x.x.x.xx',
  },
  keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'dash' },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new MosquitoScene(api, true),
  create: (api) => new MosquitoScene(api),
});
