import type { SocialState } from './types';

/** DATOS INVENTADOS para enseñar la interfaz. Ninguna de estas personas existe. */
export const demoSocialState: SocialState = {
  friends: [
    {
      id: 'demo-luna',
      name: 'Luna (demo)',
      avatar: 'violeta',
      presence: { status: 'playing', gameId: 'ultima-orbita' },
      records: {
        'ultima-orbita': { main: 34 },
        prismalia: { main: 41 },
        'goma-quemada': { herradura: 31.42 },
        botarin: { main: 310 },
      },
    },
    {
      id: 'demo-teo',
      name: 'Teo (demo)',
      avatar: 'sol',
      presence: { status: 'online' },
      records: {
        'ultima-orbita': { main: 21 },
        micelio: { main: 12 },
        'goma-quemada': { herradura: 28.75 },
        'paso-doble': { main: 17 },
      },
    },
    {
      id: 'demo-vera',
      name: 'Vera (demo)',
      avatar: 'menta',
      presence: { status: 'offline', lastSeen: 3 },
      records: { prismalia: { main: 28 }, botarin: { main: 522 }, 'paso-doble': { main: 9 }, micelio: { main: 20 } },
    },
  ],
  requests: [
    { id: 'demo-req-1', from: { id: 'demo-izan', name: 'Izan (demo)', avatar: 'lima' } },
    { id: 'demo-req-2', from: { id: 'demo-noa', name: 'Noa (demo)', avatar: 'chicle' } },
  ],
};
