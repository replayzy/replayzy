import { createCanvasGame } from '@/game-kit';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { PulpoDjScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 860, height: 620 }, portrait: { width: 460, height: 760 } },
  background: '#0b0f2e',
  font: '\'Tilt Neon\'',
  gesture: 'tap',
  fingers: 4,
  voice: { wave: 'sine', pitch: 1 },
  keys: { KeyD: 'a', KeyF: 'b', KeyJ: 'c', KeyK: 'd', ArrowLeft: 'a', ArrowDown: 'b', ArrowUp: 'c', ArrowRight: 'd', Space: 'fever', Enter: 'fever' },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new PulpoDjScene(api, true),
  create: (api) => new PulpoDjScene(api),
});
