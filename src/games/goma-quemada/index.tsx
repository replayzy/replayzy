import { createCanvasGame } from '@/game-kit';
import { createStudioStage } from '@/game-kit/studio';
import { BAG } from './bag';
import { CarShowcase, RaceScene } from './scene';
import { TRACKS } from './tracks';
import type { Track } from './tracks';
import './theme.css';

/** Silueta del circuito para el menú. */
function outline(line: Track['line']) {
  const xs = line.map((point) => point.x);
  const ys = line.map((point) => point.y);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return {
    path: `M${line.filter((_, i) => i % 3 === 0).map((point) => `${Math.round(point.x)} ${Math.round(point.y)}`).join('L')}Z`,
    viewBox: `${x} ${y} ${Math.max(...xs) - x} ${Math.max(...ys) - y}`,
  };
}

export default createCanvasGame({
  view: { landscape: { width: 900, height: 600 }, portrait: { width: 600, height: 800 } },
  background: '#14161a',
  look: 'studio',
  font: "'Barlow Condensed'",
  gesture: 'steer',
  voice: { wave: 'sawtooth', pitch: 0.8 },
  music: {
    bpm: 148, root: 82.4, scale: [0, 2, 3, 5, 7, 8, 10], bassWave: 'sawtooth', leadWave: 'square', drum: 'x...x...x...x.x.',
    bass: '0.0.0.0.0.0.0.0.5.5.5.5.6.6.6.6.',
    lead: '4..4.3..2...0...5..5.4..3...4...4..4.3..2...0...3..4.5..6...7...',
  },
  keys: {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowDown: 'brake', KeyS: 'brake', Space: 'fire', Enter: 'fire', ArrowUp: 'fire', KeyW: 'fire',
  },
  touchButtons: [
    { action: 'left', label: 'Girar a la izquierda', icon: 'left', side: 'left' },
    { action: 'right', label: 'Girar a la derecha', icon: 'right', side: 'left' },
    { action: 'brake', label: 'Frenar', icon: 'down', side: 'right' },
    { action: 'fire', label: 'Usar el objeto', icon: 'bolt', side: 'right' },
  ],
  bag: BAG,
  stage: createStudioStage,
  showcase: (api) => new CarShowcase(api),
  levels: {
    noun: 'Circuito',
    items: TRACKS.map(({ id, name, hint, line }) => ({ id, name, hint, shape: outline(line) })),
    unlock: 'all',
    scoring: 'perLevel',
  },
  create: (api) => new RaceScene(api),
});
