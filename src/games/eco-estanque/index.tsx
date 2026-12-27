import { createCanvasGame } from '@/game-kit';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { EcoEstanqueScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 860, height: 580 }, portrait: { width: 470, height: 760 } },
  background: '#12343f',
  font: '\'Kavoon\'',
  gesture: 'tap',
  calm: false,
  voice: { wave: 'sine', pitch: 1 },
  keys: { Digit1: 'n1', Digit2: 'n2', Digit3: 'n3', Digit4: 'n4', Digit5: 'n5', Digit6: 'n6', Digit7: 'n7', Space: 'repeat', KeyR: 'repeat' },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new EcoEstanqueScene(api, true),
  create: (api) => new EcoEstanqueScene(api),
});
