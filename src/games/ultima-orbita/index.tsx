import { createCanvasGame } from '@/game-kit';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { OrbitScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 760, height: 620 }, portrait: { width: 500, height: 720 } },
  background: '#07080c',
  look: 'studio',
  font: "'Barlow Condensed'",
  gesture: 'tap',
  voice: { wave: 'sine' },
  music: {
    bpm: 84, root: 73.4, scale: [0, 2, 3, 5, 7, 9, 10],
    bass: '0.......0.......3.......4.......',
    lead: '0.2.4.6.4.2.0.2.3.5.7.9.7.5.3.5.0.2.4.6.7.6.4.2.1.3.4.6.8.6.4.3.',
  },
  keys: { Space: 'launch', ArrowUp: 'launch', KeyW: 'launch', Enter: 'launch' },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new OrbitScene(api, true),
  create: (api) => new OrbitScene(api),
});
