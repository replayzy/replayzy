import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { CastilloDeArenaScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 940, height: 590 }, portrait: { width: 470, height: 800 } },
  background: '#f5d28e',
  font: '\'Chango\'',
  gesture: 'tap',
  voice: { wave: 'triangle', pitch: 1 },
  music: {
    bpm: 110, root: 130.8, scale: [0, 2, 4, 5, 7, 9, 11],
    bass: '0..0..4.3..3..4.0..0..4.4..5..4.',
    lead: '4.5.7...7.5.4...3.4.5...4.......4.5.7...9.7.5...4.3.2...0.......',
    drum: 'x..x..x.x..x..xx',
  },
  levels: { noun: 'Playa', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name }) => ({ id, name })) },
  create: (api) => new CastilloDeArenaScene(api),
});
