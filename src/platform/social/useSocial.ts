import { useSyncExternalStore } from 'react';
import { account } from '../account/account';
import { api } from '../account/api';
import { createLiveSocialService } from './liveSocialService';

export const socialService = createLiveSocialService(api);
// Al salir no debe quedar en pantalla la lista de quien estaba antes.
account.subscribe(() => {
  if (account.getSnapshot().status === 'signedOut') socialService.clear();
});

export const useSocial = () =>
  useSyncExternalStore(socialService.subscribe, socialService.getSnapshot, socialService.getSnapshot);
