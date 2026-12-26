/** API pública para juegos: importa siempre desde `@/game-kit`. */
export { createCanvasGame } from './CanvasGame';
export { STEP } from './types';
export type { GameResult, HudItem, LevelOption, PointerInput, Scene, SceneApi, View } from './types';
export { Particles, Popups, Shake } from './particles';
export { circle, glow, roundRect, text } from './draw';
export * from './math';
