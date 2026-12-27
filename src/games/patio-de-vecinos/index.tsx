import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { PatioDeVecinosScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 820, height: 620 }, portrait: { width: 460, height: 760 } },
  background: '#1e2348',
  font: '\'Bowlby One\'',
  gesture: 'tap',
  calm: false,
  voice: { wave: 'square', pitch: 1.1 },
  music: {
    bpm: 84, root: 110, scale: [0, 3, 5, 6, 7, 10],
    bass: '0...2...4...5...0...2...4...2...',
    lead: '....4.5.4...2...........2.4.0...',
    drum: 'x..x..x.x..x..x.',
  },
  keys: { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Space: 'tap', Enter: 'tap', Backspace: 'undo', KeyZ: 'undo', KeyH: 'hint' },
  levels: { noun: 'Portal', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name }) => ({ id, name })) },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new PatioDeVecinosScene(api, true),
  create: (api) => new PatioDeVecinosScene(api),
});
