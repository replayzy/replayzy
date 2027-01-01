import { createCanvasGame } from '@/game-kit';
import { BAG } from './bag';
import { LEVELS } from './levels';
import { CotaCeroScene, HangarShowcase } from './scene';
import { fetchScore } from './score';
import { playCockpit } from './sound';
import { createSkyStage } from './view/stage';
import './theme.css';

if (typeof window !== 'undefined') void fetchScore();

export default createCanvasGame({
  view: { landscape: { width: 860, height: 540 }, portrait: { width: 440, height: 760 } },
  background: '#0f1418',
  look: 'studio',
  font: '\'Barlow Condensed\'',
  gesture: 'steer',
  voice: { wave: 'triangle', pitch: 0.8 },
  music: playCockpit,
  keys: {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    Space: 'fire', KeyE: 'missile', Enter: 'missile', KeyQ: 'flare', KeyF: 'flare', ShiftLeft: 'boost', ShiftRight: 'boost', KeyC: 'brake',
  },
  touchButtons: [
    { action: 'flare', label: 'Bengalas', icon: 'down', side: 'left' },
    { action: 'boost', label: 'Turbo', icon: 'up', side: 'right' },
    { action: 'missile', label: 'Misil', icon: 'bolt', side: 'right' },
  ],
  fingers: 2,
  levels: { noun: 'Misión', unlock: 'sequential', scoring: 'stars', items: LEVELS.map(({ id, name, goal }) => ({ id, name, hint: goal })) },
  bag: BAG,
  stage: createSkyStage,
  showcase: (api) => new HangarShowcase(api),
  create: (api) => new CotaCeroScene(api),
});
