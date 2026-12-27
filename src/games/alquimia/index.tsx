import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { AlquimiaScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 820, height: 600 }, portrait: { width: 460, height: 760 } },
  background: '#efe0bb',
  font: '\'Metamorphous\'',
  gesture: 'tap',
  calm: false,
  voice: { wave: 'sine', pitch: 1.1 },
  music: {
    bpm: 80, root: 98, scale: [0, 2, 3, 5, 7, 9, 10],
    bass: '0.......0.......5.......3.......',
    lead: '4...5...4...3...4.......7.......6...5...4...2...3.......0.......',
  },
  keys: { ArrowLeft: 'left', ArrowRight: 'right', Space: 'tap', Enter: 'tap', KeyZ: 'undo', Backspace: 'undo' },
  levels: { noun: 'Receta', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name }) => ({ id, name })) },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new AlquimiaScene(api, true),
  create: (api) => new AlquimiaScene(api),
});
