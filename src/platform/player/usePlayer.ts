import { useSyncExternalStore } from 'react';
import { createPlayerStore } from './playerStore';
import { defaultPlayer } from './schema';
import { browserStorage } from './storage';

export const playerStore = createPlayerStore(
  typeof window === 'undefined' ? { load: () => null, save: () => true } : browserStorage,
);

/** El HTML prerenderizado siempre muestra un jugador nuevo; tras hidratar entra el real. */
const serverPlayer = defaultPlayer();

export const usePlayer = () =>
  useSyncExternalStore(playerStore.subscribe, playerStore.getSnapshot, () => serverPlayer);
