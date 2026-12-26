/** Lee y valida las variables de entorno. Las claves solo existen aquí, nunca en la web. */
export interface Config {
  port: number;
  /** Dirección pública de la web, la que ve el navegador. */
  siteUrl: string;
  /** Webs desde las que se puede entrar en una sala: la principal y las de PARTY_ORIGINS. */
  origins: string[];
  redis: { url: string; token: string } | null;
  google: { clientId: string; clientSecret: string } | null;
  /** Entrar sin Google, solo para desarrollar en local. */
  devLogin: boolean;
}

export function readConfig(env: Record<string, string | undefined>): Config {
  const hosted = env.RENDER !== undefined || env.NODE_ENV === 'production';
  const pair = (a: string, b: string): [string, string] | null => {
    const [x, y] = [env[a], env[b]];
    if (Boolean(x) !== Boolean(y)) throw new Error(`Define ${a} y ${b}, o ninguna de las dos`);
    return x && y ? [x, y] : null;
  };
  const redis = pair('UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN');
  const google = pair('GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET');
  const siteUrl = (env.SITE_URL ?? (hosted ? '' : 'http://localhost:5173')).replace(/\/+$/, '');

  if (!siteUrl) throw new Error('Falta SITE_URL');
  if (hosted && !siteUrl.startsWith('https://')) throw new Error('SITE_URL debe empezar por https://');
  if (hosted && !redis) throw new Error('Faltan UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN');
  if (hosted && env.DEV_LOGIN) throw new Error('DEV_LOGIN no se puede usar en un servidor publicado');
  return {
    port: Number(env.PORT) || 8787,
    siteUrl,
    origins: [siteUrl, ...(env.PARTY_ORIGINS ?? '').split(',').map((origin) => origin.trim()).filter(Boolean)],
    redis: redis && { url: redis[0].replace(/\/+$/, ''), token: redis[1] },
    google: google && { clientId: google[0], clientSecret: google[1] },
    devLogin: env.DEV_LOGIN === '1',
  };
}
