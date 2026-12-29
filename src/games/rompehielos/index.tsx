import { createCanvasGame } from '@/game-kit';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { LEVELS } from './levels';
import { RompehielosScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 860, height: 700 }, portrait: { width: 440, height: 760 } },
  background: '#0e181d',
  look: 'studio',
  font: "'Barlow Condensed'",
  gesture: 'drag',
  calm: false,
  voice: { wave: 'square', pitch: 1.2 },
  music: {
    bpm: 134, root: 110, scale: [0, 2, 4, 5, 7, 9, 11],
    bass: '0..0.0..5..5.5..3..3.3..4..4.4..',
    lead: '7.8.7.4.....5.4.5.7.9.7.....4...5.6.5.3.....2.3.4...6...7.......',
    drum: 'x..xx.x.x..xx.xx',
  },
  keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'launch', ArrowUp: 'launch' },
  levels: { noun: 'Mar', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name }) => ({ id, name })) },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new RompehielosScene(api, true),
  create: (api) => new RompehielosScene(api),
});
