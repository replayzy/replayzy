import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { ChapasScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 960, height: 600 }, portrait: { width: 460, height: 780 } },
  background: '#1c1511',
  look: 'studio',
  font: '\'Bevan\'',
  gesture: 'drag',
  calm: false,
  voice: { wave: 'triangle', pitch: 1.2 },
  music: {
    bpm: 138, root: 130.8, scale: [0, 2, 4, 5, 7, 9, 11],
    bass: '0.4.0.4.3.5.3.5.4.6.4.6.0.4.2.1.',
    lead: '2.4.7...7.6.5.4.5...3.......1.3.6...6.5.4.3.4...2.......',
    drum: 'x.xxx.x.x.xxx.xx',
  },
  levels: { noun: 'Rival', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name }) => ({ id, name })) },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new ChapasScene(api, true),
  create: (api) => new ChapasScene(api),
});
