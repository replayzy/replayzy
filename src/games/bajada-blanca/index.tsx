import { createCanvasGame } from '@/game-kit';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { BajadaBlancaScene, SkiShowcase } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 760, height: 620 }, portrait: { width: 460, height: 760 } },
  background: '#101820',
  look: 'studio',
  font: "'Barlow Condensed'",
  gesture: 'drag',
  voice: { wave: 'sine', pitch: 1.2 },
  music: {
    bpm: 132, root: 130.8, scale: [0, 2, 4, 5, 7, 9, 11],
    bass: '0.4.0.4.5.4.5.4.3.4.3.4.4.4.4.4.',
    lead: '4..5..7.....9.7.5..4..5.........3..4..5.....7.5.4..2..0.........',
    drum: 'x.x.x.x.x.x.x.xx',
  },
  keys: { Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new SkiShowcase(api),
  create: (api) => new BajadaBlancaScene(api),
});
