import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { MuseoDeNocheScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 820, height: 600 }, portrait: { width: 460, height: 760 } },
  background: '#10131f',
  font: '\'Abril Fatface\'',
  gesture: 'tap',
  calm: false,
  voice: { wave: 'sine', pitch: 0.8 },
  music: {
    bpm: 72, root: 98, scale: [0, 2, 3, 5, 7, 8, 10],
    bass: '0.......4.......5.......4.......',
    lead: '7.......9...8...7.......4.......5.......7...5...4...............',
  },
  keys: { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Space: 'tap', Enter: 'tap' },
  levels: { noun: 'Sala', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name }) => ({ id, name })) },
  create: (api) => new MuseoDeNocheScene(api),
});
