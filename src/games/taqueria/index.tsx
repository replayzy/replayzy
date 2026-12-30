import { createCanvasGame } from '@/game-kit';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { DAYS } from './days';
import { StandShowcase, TaqueriaScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 900, height: 590 }, portrait: { width: 450, height: 800 } },
  background: '#1c1815',
  look: 'studio',
  font: "'Barlow Condensed'",
  gesture: 'tap',
  voice: { wave: 'square', pitch: 1.1 },
  music: {
    bpm: 144, root: 130.8, scale: [0, 2, 4, 5, 7, 9, 11],
    bass: '0.4.4.0.4.4.4.1.1.4.1.1.0.4.4.4.',
    lead: '4.4.4...5.4.3.4.2.......3.3.3...4.3.2.3.4.......7.5.4.2.0.......',
    drum: 'x.xxx.xxx.xxx.x.',
  },
  levels: { noun: 'Día', unlock: 'sequential', scoring: 'stars', items: DAYS.map(({ id, name }) => ({ id, name })) },
  keys: {
    Digit1: 't1', Digit2: 't2', Digit3: 't3', Digit4: 't4', Digit5: 't5', Digit6: 't6', Digit7: 't7', Digit8: 't8', Digit9: 't9',
    KeyQ: 'b0', KeyW: 'b1', KeyE: 'b2', KeyA: 'g0', KeyS: 'g1', KeyD: 'g2', KeyF: 'g3', KeyZ: 'd0', KeyX: 'd1',
  },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new StandShowcase(api),
  create: (api) => new TaqueriaScene(api),
});
