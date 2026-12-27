import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { PanalScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 820, height: 620 }, portrait: { width: 460, height: 740 } },
  background: '#ffb81c',
  font: '\'Modak\'',
  gesture: 'tap',
  calm: false,
  voice: { wave: 'triangle', pitch: 1.2 },
  music: {
    bpm: 100, root: 123.5, scale: [0, 2, 4, 5, 7, 9, 11],
    bass: '0..0..4.3..3..4.',
    lead: '4.5.4.2.....0.2.4.5.7.5.........',
    drum: 'x..x..x.x..x..x.',
  },
  keys: { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Space: 'tap', Enter: 'tap', KeyM: 'mark', KeyP: 'scout' },
  levels: { noun: 'Tarro', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name }) => ({ id, name })) },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new PanalScene(api, true),
  create: (api) => new PanalScene(api),
});
