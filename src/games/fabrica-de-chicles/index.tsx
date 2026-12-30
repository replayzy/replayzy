import { createCanvasGame } from '@/game-kit';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { FabricaDeChiclesScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 820, height: 720 }, portrait: { width: 430, height: 740 } },
  background: '#1c1210',
  look: 'studio',
  font: "'Barlow Condensed'",
  gesture: 'drag',
  voice: { wave: 'triangle', pitch: 1.5 },
  music: {
    bpm: 128, root: 130.8, scale: [0, 2, 4, 5, 7, 9, 11],
    bass: '0..4..0.5..4..5.3..5..3.4..6..4.',
    lead: '7.7.4.5.7...9.7.5.5.3.4.5.......4.4.2.3.4...5.4.2.1.2.4.0.......',
    drum: 'x..x..x.x..x.xx.',
  },
  keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'fire', ArrowUp: 'fire', ArrowDown: 'down' },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new FabricaDeChiclesScene(api, true),
  create: (api) => new FabricaDeChiclesScene(api),
});
