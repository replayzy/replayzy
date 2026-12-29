import { createCanvasGame } from '@/game-kit';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { AzulejoScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 820, height: 600 }, portrait: { width: 460, height: 780 } },
  background: '#1b2230',
  look: 'studio',
  font: '\'Yeseva One\'',
  gesture: 'drag',
  calm: false,
  voice: { wave: 'triangle', pitch: 1.3 },
  music: {
    bpm: 88, root: 110, scale: [0, 2, 3, 5, 7, 8, 10],
    bass: '0...4...3...4...0...4...5...4...',
    lead: '7.......6.5.4...5.......4.3.2...3...4...5...3...2...............',
  },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new AzulejoScene(api, true),
  create: (api) => new AzulejoScene(api),
});
