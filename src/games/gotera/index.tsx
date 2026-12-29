import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { GoteraScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 820, height: 600 }, portrait: { width: 460, height: 760 } },
  background: '#12191c',
  look: 'studio',
  font: "'Barlow Condensed'",
  gesture: 'tap',
  calm: false,
  voice: { wave: 'sine', pitch: 1.3 },
  music: {
    bpm: 96, root: 130.8, scale: [0, 2, 4, 7, 9],
    bass: '0.......3.......2.......4.......',
    lead: '..4.5...7...5...4.5.....2.......',
    drum: 'x.....x.....x...',
  },
  keys: { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Digit1: 'key', KeyL: 'key', Space: 'turn', Enter: 'turn' },
  levels: { noun: 'Plano', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name }) => ({ id, name })) },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new GoteraScene(api, true),
  create: (api) => new GoteraScene(api),
});
