import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { PasoDobleScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 780, height: 490 }, portrait: { width: 460, height: 600 } },
  background: '#c3f1f8',
  font: "'Bungee'",
  gesture: 'run',
  voice: { wave: 'square', pitch: 1.1 },
  music: {
    bpm: 126, root: 98, scale: [0, 2, 4, 5, 7, 9, 11], bassWave: 'square', leadWave: 'square', drum: 'x.......x.......',
    bass: '0.4.0.4.5.2.5.2.3.7.3.7.4.8.4.8.',
    lead: '2.24..2.4...7...5.54..3.2...1...2.24..2.4...7...6.65..4.7.......',
  },
  keys: {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    Space: 'jump', ArrowUp: 'jump', KeyW: 'jump',
  },
  touchButtons: [
    { action: 'left', label: 'Izquierda', icon: 'left', side: 'left' },
    { action: 'right', label: 'Derecha', icon: 'right', side: 'left' },
    { action: 'jump', label: 'Saltar', icon: 'up', side: 'right' },
  ],
  levels: {
    noun: 'Nivel',
    items: LEVELS.map(({ id, name, hint }) => ({ id, name, hint })),
    unlock: 'sequential',
    scoring: 'stars',
  },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new PasoDobleScene(api, true),
  create: (api) => new PasoDobleScene(api),
});
