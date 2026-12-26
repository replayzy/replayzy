import { createCanvasGame } from '@/game-kit';
import { GameScene } from './scene';

export default createCanvasGame({
  // Espacio mínimo visible, en unidades del juego, en horizontal y en vertical.
  view: { landscape: { width: 800, height: 600 }, portrait: { width: 480, height: 720 } },
  background: '#171a26',
  create: (api) => new GameScene(api),
});
