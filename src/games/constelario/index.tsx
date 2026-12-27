import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { ConstelarioScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 800, height: 620 }, portrait: { width: 460, height: 720 } },
  background: '#0f2438',
  font: '\'IM Fell English SC\'',
  gesture: 'drag',
  calm: false,
  voice: { wave: 'sine', pitch: 1.5 },
  music: {
    bpm: 66, root: 110, scale: [0, 2, 4, 7, 9],
    bass: '0...............3...............',
    lead: '7...9...8...7...........5.......4...5...7...4...................',
  },
  keys: { ArrowLeft: 'left', ArrowRight: 'right', Space: 'tap', Enter: 'tap', Backspace: 'undo' },
  levels: { noun: 'Lámina', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name }) => ({ id, name })) },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new ConstelarioScene(api, true),
  create: (api) => new ConstelarioScene(api),
});
