import { createCanvasGame } from '@/game-kit';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { DueloAlSolScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 780, height: 620 }, portrait: { width: 460, height: 740 } },
  background: '#1c130e',
  look: 'studio',
  font: "'Barlow Condensed'",
  gesture: 'tap',
  voice: { wave: 'square', pitch: 0.9 },
  music: {
    bpm: 92, root: 110, scale: [0, 3, 5, 7, 10], bassWave: 'triangle', leadWave: 'triangle',
    bass: '0...3...0...4...',
    lead: '4.......5.4.3...2.......0.......4.......5.7.5...4...............',
    drum: 'x.xxx.xxx.xxx.xx',
  },
  keys: { Space: 'tap', Enter: 'tap', ArrowUp: 'tap', ArrowLeft: 'left', ArrowRight: 'right', KeyA: 'left', KeyD: 'right' },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new DueloAlSolScene(api, true),
  create: (api) => new DueloAlSolScene(api),
});
