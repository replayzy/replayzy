import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { GatoBlancoGatoNegroScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 800, height: 620 }, portrait: { width: 460, height: 680 } },
  background: '#3a3f58',
  font: '\'Oi\'',
  gesture: 'tap',
  calm: false,
  voice: { wave: 'sine', pitch: 0.8 },
  music: {
    bpm: 94, root: 98, scale: [0, 3, 5, 6, 7, 10],
    bass: '0.....4.5.....4.0.....4.2...1...',
    lead: '....4.5.4.2.0.......2.4.5...4...',
    drum: 'x..x....x..x..x.',
  },
  keys: { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Digit1: 'mouse', Digit2: 'box', Backspace: 'undo', Space: 'tap', Enter: 'tap' },
  levels: { noun: 'Tejado', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name }) => ({ id, name })) },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new GatoBlancoGatoNegroScene(api, true),
  create: (api) => new GatoBlancoGatoNegroScene(api),
});
