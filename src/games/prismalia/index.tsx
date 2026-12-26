import { createCanvasGame } from '@/game-kit';
import { LEVEL_COUNT } from './generator';
import { PrismaliaScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 620, height: 620 }, portrait: { width: 460, height: 560 } },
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
    ArrowDown: 'down', KeyS: 'down', Space: 'flip', Enter: 'flip',
  },
  levels: {
    noun: 'Nivel',
    items: Array.from({ length: LEVEL_COUNT }, (_, i) => ({ id: String(i + 1), name: String(i + 1) })),
    unlock: 'sequential',
    scoring: 'stars',
  },
  create: (api) => new PrismaliaScene(api),
});
