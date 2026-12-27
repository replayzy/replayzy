import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { CuatroLunasScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 800, height: 640 }, portrait: { width: 460, height: 680 } },
  background: '#241a52',
  font: '\'Macondo\'',
  gesture: 'tap',
  calm: false,
  voice: { wave: 'sine', pitch: 1.1 },
  music: {
    bpm: 78, root: 98, scale: [0, 1, 4, 5, 7, 8, 10],
    bass: '0...4...0...4...1...5...0...4...',
    lead: '4.....5.4.2.1.0.....1...2.......4.....5.7...8.7.5...4...........',
    drum: 'x.....x.x.....x.',
  },
  keys: { ArrowLeft: 'left', ArrowRight: 'right', Space: 'tap', Enter: 'tap', ArrowDown: 'tap', Digit1: 'comet', Digit2: 'eclipse', Backspace: 'undo' },
  levels: { noun: 'Rival', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name }) => ({ id, name })) },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new CuatroLunasScene(api, true),
  create: (api) => new CuatroLunasScene(api),
});
