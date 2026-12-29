import { createCanvasGame } from '@/game-kit';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { VolcanScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 860, height: 680 }, portrait: { width: 430, height: 760 } },
  background: '#14100f',
  look: 'studio',
  font: "'Barlow Condensed'",
  gesture: 'tap',
  voice: { wave: 'square', pitch: 0.9 },
  music: {
    bpm: 126, root: 87.3, scale: [0, 2, 4, 5, 7, 9, 10],
    bass: '0..4..5.7..5..4.3..5..7.4..2..1.',
    lead: '4.5.4...2.4.....7.8.7...5.4.....',
    drum: 'x..xx.x.x..xx.xx',
  },
  keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'launch' },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new VolcanScene(api, true),
  create: (api) => new VolcanScene(api),
});
