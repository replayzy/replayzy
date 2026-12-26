/** API pública para juegos: importa siempre desde `@/game-kit`. */
export { createCanvasGame } from './CanvasGame';
export { STEP } from './types';
export type { BagConfig } from './bag';
export type { GameResult, HudItem, LevelOption, PointerInput, Scene, SceneApi, Side, View } from './types';
export { Particles, Popups, Shake } from './particles';
export { BaseScene } from './BaseScene';
export { fitBoard } from './board';
export { at, circle, ellipse, glow, line, paint, poly, rivalFace, roundRect, text } from './draw';
export type { Point } from './draw';
export * from './math';
