import { beforeEach, describe, expect, it } from 'vitest';
import { exportJWK, generateKeyPair, createLocalJWKSet, SignJWT } from 'jose';
import type { SocialState } from '@/platform/social/types';
import { defaultPlayer } from '@/platform/player/schema';
import { createApp, safeReturn } from './app';
import { readConfig } from './config';
import { createGoogle } from './google';
import { createMemoryRedis, createUpstashRedis } from './redis';
import type { Redis } from './redis';

const SITE = 'https://replayzy.test';
/** Con `TEST_REDIS_URL` se usa un Redis real a través de la misma API HTTP que Upstash. */
const url = process.env.TEST_REDIS_URL;

let time = 1_000_000_000;
let redis: Redis;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
  redis = url ? createUpstashRedis({ url, token: 'test' }) : createMemoryRedis(() => time);
  if (url) await redis.run(['FLUSHALL']);
  app = createApp({ siteUrl: SITE, redis, google: null, devLogin: true, now: () => time });
});

const cookieOf = (response: Response) => response.headers.getSetCookie().map((item) => item.split(';')[0]).join('; ');

async function enter(name: string) {
  const cookie = cookieOf(await app.request(`/api/auth/dev?como=${name}`));
  const call = async (method: string, path: string, body?: unknown, origin = SITE) => {
    const response = await app.request(`/api${path}`, {
      method, headers: { cookie, origin, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, headers: response.headers, body: await response.json() };
  };
  const { user } = (await call('GET', '/me')).body;
  await call('PUT', '/progress', { rev: 0, data: { ...defaultPlayer(), profile: { name, avatar: 'sol' } } });
  const social = async () => (await call('GET', '/friends')).body as SocialState;
  return { id: user.id as string, code: user.code as string, call, social };
}

describe('amistades', () => {
  it('solicitud, aceptación, marcas, presencia y despedida', async () => {
    const [ana, leo] = [await enter('Ana'), await enter('Leo')];
    expect((await ana.call('POST', '/friends/requests', { code: leo.code.toLowerCase() })).body.sent).toMatchObject([{ name: 'Leo' }]);
    expect((await leo.social()).requests).toEqual([{ id: ana.id, name: 'Ana', avatar: 'sol' }]);
    expect((await ana.social()).friends).toEqual([]);

    await leo.call('POST', `/friends/requests/${ana.id}/accept`);
    const data = { ...defaultPlayer(), profile: { name: 'Leo', avatar: 'cian' }, records: { botarin: { main: { value: 310, at: 1 } } } };
    await leo.call('PUT', '/progress', { rev: 1, data });
    await leo.call('POST', '/presence', { gameId: 'botarin' });
    expect(await ana.social()).toEqual({
      friends: [{ id: leo.id, name: 'Leo', avatar: 'cian', presence: { status: 'playing', gameId: 'botarin' }, records: { botarin: { main: 310 } } }],
      requests: [], sent: [], blocked: [],
    });
    const seen = time;
    time += 200_000;
    expect((await ana.social()).friends[0]?.presence).toEqual({ status: 'offline', lastSeen: seen });

    await ana.call('DELETE', `/friends/${leo.id}`);
    expect((await leo.social()).friends).toEqual([]);
  });

  it('si los dos se añaden, quedan como amigos', async () => {
    const [ana, leo] = [await enter('Ana'), await enter('Leo')];
    await ana.call('POST', '/friends/requests', { code: leo.code });
    expect((await leo.call('POST', '/friends/requests', { code: ana.code })).body.friends).toHaveLength(1);
    expect((await ana.social())).toMatchObject({ friends: [{ name: 'Leo' }], sent: [], requests: [] });
  });

  it('no se puede aceptar una solicitud que nadie ha enviado', async () => {
    const [ana, leo] = [await enter('Ana'), await enter('Leo')];
    expect((await ana.call('POST', `/friends/requests/${leo.id}/accept`)).status).toBe(404);
    expect((await ana.social()).friends).toEqual([]);
  });

  it('rechazar y cancelar limpian las dos listas', async () => {
    const [ana, leo] = [await enter('Ana'), await enter('Leo')];
    await ana.call('POST', '/friends/requests', { code: leo.code });
    await leo.call('DELETE', `/friends/requests/${ana.id}`);
    expect((await ana.social()).sent).toEqual([]);
    await ana.call('POST', '/friends/requests', { code: leo.code });
    await ana.call('DELETE', `/friends/sent/${leo.id}`);
    expect((await leo.social()).requests).toEqual([]);
  });

  it('bloquear rompe la amistad y las nuevas solicitudes no llegan ni se delatan', async () => {
    const [ana, leo] = [await enter('Ana'), await enter('Leo')];
    await ana.call('POST', '/friends/requests', { code: leo.code });
    await leo.call('POST', `/blocks/${ana.id}`);
    expect((await leo.social()).blocked).toMatchObject([{ name: 'Ana' }]);
    expect((await ana.call('POST', '/friends/requests', { code: leo.code })).status).toBe(200);
    expect((await leo.social()).requests).toEqual([]);
    await leo.call('DELETE', `/blocks/${ana.id}`);
    expect((await leo.social()).blocked).toEqual([]);
  });

  it('explica los códigos que no valen', async () => {
    const ana = await enter('Ana');
    const send = async (code: string) => (await ana.call('POST', '/friends/requests', { code })).body.error;
    expect([await send('ABC'), await send('22222222'), await send(ana.code)]).toEqual(['bad_code', 'unknown_code', 'self']);
  });
});

describe('cuenta', () => {
  it('el progreso no se pisa entre dispositivos y se valida', async () => {
    const ana = await enter('Ana');
    const data = { ...defaultPlayer(), favorites: ['a', 7], extra: 'no' };
    expect((await ana.call('PUT', '/progress', { rev: 0, data })).status).toBe(409);
    const [one, two] = await Promise.all([ana.call('PUT', '/progress', { rev: 1, data }), ana.call('PUT', '/progress', { rev: 1, data })]);
    expect([one.status, two.status].sort()).toEqual([200, 409]);
    const saved = (await ana.call('GET', '/progress')).body;
    expect(saved).toMatchObject({ rev: 2, data: { favorites: ['a'] } });
    expect(saved.data.extra).toBeUndefined();
    expect((await ana.call('PUT', '/progress', { rev: 2, data: { x: 'y'.repeat(600_000) } })).status).toBe(413);
  });

  it('salir invalida la sesión', async () => {
    const ana = await enter('Ana');
    await ana.call('POST', '/auth/logout');
    expect((await ana.call('GET', '/me')).body.user).toBeNull();
    expect((await ana.call('GET', '/friends')).status).toBe(401);
  });

  it('borrar la cuenta no deja rastro', async () => {
    const [ana, leo, sara] = [await enter('Ana'), await enter('Leo'), await enter('Sara')];
    await ana.call('POST', '/friends/requests', { code: leo.code });
    await leo.call('POST', `/friends/requests/${ana.id}/accept`);
    await ana.call('POST', '/friends/requests', { code: sara.code });
    await ana.call('DELETE', '/me');
    expect((await leo.social()).friends).toEqual([]);
    expect((await sara.social()).requests).toEqual([]);
    expect((await ana.call('GET', '/me')).body.user).toBeNull();
    expect((await leo.call('POST', '/friends/requests', { code: ana.code })).status).toBe(404);
    expect((await enter('Ana')).id).not.toBe(ana.id);
  });

  it('rechaza cambios desde otra web y no deja respuestas en caché', async () => {
    const ana = await enter('Ana');
    expect((await ana.call('DELETE', '/me', undefined, 'https://malo.test')).status).toBe(403);
    const me = await ana.call('GET', '/me');
    expect(me.body.user).toEqual({ id: ana.id, code: ana.code });
    expect(me.headers.get('cache-control')).toBe('private, no-store');
  });

  it('limita las solicitudes', async () => {
    const ana = await enter('Ana');
    let status = 0;
    for (let i = 0; i < 31; i++) status = (await ana.call('POST', '/friends/requests', { code: '22222222' })).status;
    expect(status).toBe(429);
  });
});

describe('entrada con Google', () => {
  async function setup(claims: (nonce: string) => { nonce?: string; aud?: string }) {
    const { publicKey, privateKey } = await generateKeyPair('RS256');
    const keySet = createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), alg: 'RS256' }] });
    let nonce = '';
    const google = createGoogle({
      clientId: 'client', clientSecret: 'secret', redirectUri: `${SITE}/api/auth/callback`, keySet,
      request: async () => {
        const { nonce: sent = nonce, aud = 'client' } = claims(nonce);
        const token = await new SignJWT({ nonce: sent }).setProtectedHeader({ alg: 'RS256' }).setSubject('google-1')
          .setIssuer('https://accounts.google.com').setAudience(aud).setExpirationTime('5m').sign(privateKey);
        return Response.json({ id_token: token });
      },
    });
    const site = createApp({ siteUrl: SITE, redis, google });
    const start = await site.request('/api/auth/google?volver=/profile');
    const to = new URL(start.headers.get('location')!);
    nonce = to.searchParams.get('nonce')!;
    const finish = (state = to.searchParams.get('state')!) =>
      site.request(`/api/auth/callback?code=x&state=${state}`, { headers: { cookie: cookieOf(start) } });
    return { site, start, to, finish };
  }

  it('completa la entrada con cookies seguras y sin pedir datos personales', async () => {
    const { to, start, finish } = await setup(() => ({}));
    expect(to.searchParams.get('scope')).toBe('openid');
    expect(to.searchParams.get('code_challenge_method')).toBe('S256');
    expect(start.headers.getSetCookie()[0]).toMatch(/^__Host-replayzy_login=.*HttpOnly.*Secure.*SameSite=Lax/);
    const done = await finish();
    expect(done.headers.get('location')).toBe(`${SITE}/profile`);
    expect(done.headers.getSetCookie().some((item) => /^__Host-replayzy=.*HttpOnly.*Secure/.test(item))).toBe(true);
  });

  it.each([['nonce ajeno', { nonce: 'otro' }], ['otra aplicación', { aud: 'otra' }]])('rechaza un token de %s', async (_, claims) => {
    const { finish } = await setup(() => claims);
    const done = await finish();
    expect(done.headers.get('location')).toBe(`${SITE}/friends?entrada=fallo`);
    expect(done.headers.getSetCookie().some((item) => item.startsWith('__Host-replayzy='))).toBe(false);
  });

  it('rechaza un state manipulado y no expone la entrada de desarrollo', async () => {
    const { finish, site } = await setup(() => ({}));
    expect((await finish('falso')).headers.get('location')).toContain('entrada=fallo');
    expect((await site.request('/api/auth/dev?como=ana')).status).toBe(401);
  });

  it('solo vuelve a páginas propias', () => {
    expect(['/profile', '//malo.test', '/\\malo.test', 'https://malo.test', undefined].map(safeReturn))
      .toEqual(['/profile', '/friends', '/friends', '/friends', '/friends']);
  });
});

it('la configuración publicada exige https y Redis, y prohíbe la entrada de desarrollo', () => {
  const ok = { RENDER: 'true', SITE_URL: SITE, UPSTASH_REDIS_REST_URL: 'https://r', UPSTASH_REDIS_REST_TOKEN: 't' };
  expect(readConfig(ok).google).toBeNull();
  expect(() => readConfig({ ...ok, DEV_LOGIN: '1' })).toThrow('DEV_LOGIN');
  expect(() => readConfig({ ...ok, SITE_URL: 'http://x' })).toThrow('https');
  expect(() => readConfig({ RENDER: 'true', SITE_URL: SITE })).toThrow('UPSTASH');
  expect(() => readConfig({ GOOGLE_CLIENT_ID: 'x' })).toThrow('GOOGLE_CLIENT_SECRET');
});
