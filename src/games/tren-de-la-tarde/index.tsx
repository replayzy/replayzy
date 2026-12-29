import { createCanvasGame } from '@/game-kit';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { TrenDeLaTardeScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 900, height: 680 }, portrait: { width: 470, height: 700 } },
  background: '#14181a',
  look: 'studio',
  font: "'Barlow Condensed'",
  gesture: 'swipe',
  voice: { wave: 'triangle', pitch: 0.9 },
  music: {
    bpm: 120, root: 98, scale: [0, 2, 4, 5, 7, 9, 10],
    bass: '0.0.4.4.0.0.4.4.3.3.5.5.4.4.1.1.',
    lead: '4..5..7.4...2...3..4..5.3...1...2..3..4.7.6.5.4.2...0...........',
    drum: 'xx.xxx.xxx.xxx.x',
  },
  keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new TrenDeLaTardeScene(api, true),
  create: (api) => new TrenDeLaTardeScene(api),
});
