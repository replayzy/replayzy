import { useSyncExternalStore } from 'react';
import { createDemoSocialService } from './demoSocialService';
import { demoSocialState } from './demoData';
import type { SocialService } from './types';

/** Único punto que hay que cambiar cuando exista un `ApiSocialService` real. */
export const socialService: SocialService = createDemoSocialService(demoSocialState);

export const useSocial = () =>
  useSyncExternalStore(socialService.subscribe, socialService.getSnapshot, socialService.getSnapshot);
