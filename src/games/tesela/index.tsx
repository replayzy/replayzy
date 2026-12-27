import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { TeselaScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 820, height: 640 }, portrait: { width: 460, height: 740 } },
  background: '#e9dcc3',
  font: '\'Cinzel Decorative\'',
  gesture: 'tap',
  calm: false,
  voice: { wave: 'triangle', pitch: 0.9 },
  music: {
    bpm: 76, root: 110, scale: [0, 2, 3, 5, 7, 9, 10],
    bass: '0.......4.......0.......3.......',
    lead: '4...7...6...4...5.......4.......3...4...2...0...1.......0.......',
  },
  keys: { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'place', Space: 'place', KeyX: 'brush', KeyP: 'hint' },
  levels: { noun: 'Mosaico', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name }) => ({ id, name })) },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new TeselaScene(api, true),
  create: (api) => new TeselaScene(api),
});
