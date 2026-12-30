import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { MudanzaScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 820, height: 620 }, portrait: { width: 460, height: 740 } },
  background: '#1e1c19',
  look: 'studio',
  font: "'Barlow Condensed'",
  gesture: 'swipe',
  calm: false,
  voice: { wave: 'square', pitch: 0.9 },
  music: {
    bpm: 108, root: 130.8, scale: [0, 2, 4, 5, 7, 9, 11],
    bass: '0...2...4...2...3...5...4...2...',
    lead: '4...4.5.4...2...3...3.4.3...1...2...4...7...5...4.......0.......',
    drum: 'x...x...x...x.x.',
  },
  keys: { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down', KeyZ: 'undo', Backspace: 'undo', KeyR: 'reset', KeyP: 'hint' },
  levels: { noun: 'Piso', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name }) => ({ id, name })) },
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new MudanzaScene(api, true),
  create: (api) => new MudanzaScene(api),
});
