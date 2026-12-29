import { createCanvasGame } from '@/game-kit';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { MatrioskaScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 760, height: 620 }, portrait: { width: 460, height: 700 } },
  background: '#18100d',
  look: 'studio',
  font: "'Barlow Condensed'",
  gesture: 'swipe',
  calm: false,
  voice: { wave: 'triangle', pitch: 1.1 },
  music: {
    bpm: 120, root: 110, scale: [0, 2, 3, 5, 7, 8, 11],
    bass: '0...4...0...4...3...0...4...0...',
    lead: '4...5.4.3...2...4.4.3.2.0.......7...7.5.4...3...4.3.2.1.0.......',
    drum: 'x..xx...x..xx...',
  },
  keys: { Space: 'serve', Enter: 'serve', Digit1: 'saw', Digit2: 'undo', Backspace: 'undo', ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down' },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new MatrioskaScene(api, true),
  create: (api) => new MatrioskaScene(api),
});
