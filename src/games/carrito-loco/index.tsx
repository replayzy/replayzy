import { createCanvasGame } from '@/game-kit';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { CarritoLocoScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 780, height: 640 }, portrait: { width: 450, height: 780 } },
  background: '#1f1b17',
  look: 'studio',
  font: "'Barlow Condensed'",
  gesture: 'swipe',
  voice: { wave: 'square', pitch: 1.3 },
  music: {
    bpm: 152, root: 146.8, scale: [0, 2, 4, 5, 7, 9, 11],
    bass: '0.0.4.4.3.3.4.4.5.5.4.4.3.3.4.4.',
    lead: '7.7.9.7.5.4.....5.5.7.5.4.2.....4.4.5.7.9.7.5.4.2...4...0.......',
    drum: 'x..xx.x.x..xx.x.',
  },
  keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump' },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new CarritoLocoScene(api, true),
  create: (api) => new CarritoLocoScene(api),
});
