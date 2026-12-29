import { createCanvasGame } from '@/game-kit';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { CanoaBravaScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 760, height: 620 }, portrait: { width: 460, height: 760 } },
  background: '#141a18',
  look: 'studio',
  font: "'Barlow Condensed'",
  gesture: 'steer',
  voice: { wave: 'triangle', pitch: 0.7 },
  music: {
    bpm: 126, root: 98, scale: [0, 2, 3, 5, 7, 9, 10],
    bass: '0..00...4..44...3..33...4..4.5..',
    lead: '0...2.4.5...4...2.4.2.0.........3...4.5.7...5...4.5.4.2.........',
    drum: 'x..x..x.x..x..x.',
  },
  keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new CanoaBravaScene(api, true),
  create: (api) => new CanoaBravaScene(api),
});
