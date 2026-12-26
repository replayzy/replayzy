import { useSyncExternalStore } from 'react';
import { account } from '../account/account';
import { ACCOUNTS_ENABLED, api } from '../account/api';
import { createDemoSocialService } from './demoSocialService';
import { demoSocialState } from './demoData';
import { createLiveSocialService } from './liveSocialService';
import type { SocialService } from './types';

const live = createLiveSocialService(api);
// Al salir no debe quedar en pantalla la lista de quien estaba antes.
account.subscribe(() => {
  if (account.getSnapshot().status === 'signedOut') live.clear();
});

export const socialService: SocialService = ACCOUNTS_ENABLED ? live : createDemoSocialService(demoSocialState);

export const useSocial = () =>
  useSyncExternalStore(socialService.subscribe, socialService.getSnapshot, socialService.getSnapshot);
