import { serve } from '@hono/node-server';
import { createApp } from './app';
import { readConfig } from './config';
import { createGoogle } from './google';
import { createMemoryRedis, createUpstashRedis } from './redis';
import { createRooms } from './rooms';
import { attachSockets } from './sockets';

const config = readConfig(process.env);
const google = config.google && createGoogle({ ...config.google, redirectUri: `${config.siteUrl}/api/auth/callback` });
const redis = config.redis ? createUpstashRedis(config.redis) : createMemoryRedis();

if (!config.redis) console.warn('Sin Upstash: los datos viven en memoria y se pierden al parar.');
if (!google) console.warn(config.devLogin ? 'Entrada de desarrollo activada.' : 'Sin credenciales de Google: nadie puede entrar.');

const server = serve({ fetch: createApp({ ...config, google, redis }).fetch, port: config.port }, ({ port }) =>
  console.log(`API de Replayzy en el puerto ${port}`),
);
const closeSockets = attachSockets(server, createRooms(), config.origins);
process.on('SIGTERM', () => {
  closeSockets();
  server.close(() => process.exit(0));
});
