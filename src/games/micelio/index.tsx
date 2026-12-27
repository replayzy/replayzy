import { createCanvasGame } from '@/game-kit';
import { LEVELS } from './levels';
import { createStage } from '@/game-kit/three';
import { BAG } from './bag';
import { MicelioScene } from './scene';
import './theme.css';

export default createCanvasGame({
  view: { landscape: { width: 1010, height: 640 }, portrait: { width: 580, height: 1040 } },
  background: '#7fa548',
  font: "'Caprasimo'",
  gesture: 'drag',
  voice: { wave: 'triangle', pitch: 0.75 },
  music: {
    bpm: 100, root: 87.3, scale: [0, 2, 3, 5, 7, 9, 10], leadWave: 'triangle', drum: 'x.....x.........',
    bass: '0..0..4.0..0..3.0..0..4.5..5..3.',
    lead: '..4.5...7.5.4.....4.5...3.2.0.....4.5...7.8.7...5.4.3...4.......',
  },
  keys: { Digit1: 'rain', Digit2: 'rush', Digit3: 'armor' },
  levels: {
    noun: 'Nivel',
    items: LEVELS.map(({ id, hint }) => ({ id, name: id, hint })),
    unlock: 'sequential',
    scoring: 'stars',
  },
  bag: BAG,
  stage: createStage,
  showcase: (api) => new MicelioScene(api, true),
  create: (api) => new MicelioScene(api),
});
