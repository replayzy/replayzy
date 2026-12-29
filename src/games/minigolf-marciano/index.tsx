import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { GolfShowcase, MinigolfMarcianoScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 900, height: 600 }, portrait: { width: 460, height: 740 } },
  background: '#1a1512',
  look: 'studio',
  font: '\'Atomic Age\'',
  gesture: 'drag',
  calm: false,
  voice: { wave: 'sine', pitch: 1.3 },
  music: {
    bpm: 116, root: 130.8, scale: [0, 2, 4, 6, 7, 9, 11],
    bass: '0...4...2...4...1...3...4...6...',
    lead: '4...6.4.2...3...5...4.2.1.......4.6.8.6.4...3...2...4...0.......',
    drum: 'x..x..x.x..x..x.',
  },
  levels: { noun: 'Hoyo', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name }) => ({ id, name })) },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new GolfShowcase(api),
  create: (api) => new MinigolfMarcianoScene(api),
});
