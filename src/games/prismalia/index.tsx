import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { PrismaliaScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 820, height: 640 }, portrait: { width: 460, height: 740 } },
  background: '#1c0f33',
  font: "'Limelight'",
  gesture: 'tap',
  voice: { wave: 'sine', pitch: 1.5 },
  music: {
    bpm: 72, root: 110, scale: [0, 2, 3, 5, 7, 8, 11],
    bass: '0...............5...............3...............4...............',
    lead: '..4...7...9...7...5...7...9......3.5.7...5...3....4.6.8...6.4...',
  },
  calm: false,
  keys: {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down', Space: 'flip', Enter: 'flip', KeyR: 'reset', KeyP: 'hint',
  },
  levels: {
    noun: 'Nivel',
    items: LEVELS.map(({ id }) => ({ id, name: id })),
    unlock: 'sequential',
    scoring: 'stars',
  },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new PrismaliaScene(api, true),
  create: (api) => new PrismaliaScene(api),
});
