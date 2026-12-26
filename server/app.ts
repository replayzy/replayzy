import { timingSafeEqual } from 'node:crypto';
import { Hono } from 'hono';
import type { Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { ErrorResponse, MeResponse } from '@/platform/account/contract';
import { FRIEND_CODE_LENGTH } from '@/platform/account/contract';
import { parseCode } from '@/platform/code';
import { ApiError } from './errors';
import { createFriends } from './friends';
import type { Google, PendingLogin } from './google';
import { createPresence } from './presence';
import { createRateLimit } from './rateLimit';
import type { Redis } from './redis';
import { createStore, SESSION_SECONDS, toAccount } from './store';
import type { User } from './store';

interface Options {
  siteUrl: string;
  redis: Redis;
  google: Google | null;
  devLogin?: boolean;
  now?: () => number;
}

type Env = { Variables: { user: User; token: string } };
const PROGRESS_LIMIT = 512 * 1024;

/** Solo rutas de la propia web: evita que un enlace de entrada acabe en otro sitio. */
export const safeReturn = (value: string | undefined) =>
  value && /^\/(?![/\\])[\w\-/?=&%.]*$/.test(value) ? value : '/friends';

const sameText = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export function createApp({ siteUrl, redis, google, devLogin = false, now = Date.now }: Options) {
  const secure = siteUrl.startsWith('https://');
  const prefix = secure ? '__Host-' : '';
  const SESSION = `${prefix}replayzy`;
  const PENDING = `${prefix}replayzy_login`;
  const cookie = { path: '/', httpOnly: true, secure, sameSite: 'Lax' } as const;

  const store = createStore(redis, now);
  const presence = createPresence(store.markSeen, now);
  const friends = createFriends(redis, store, presence);
  const limit = createRateLimit(now);

  const signIn = async (c: Context, sub: string, returnTo: string) => {
    const user = await store.findOrCreateUser(sub);
    setCookie(c, SESSION, await store.createSession(user.id), { ...cookie, maxAge: SESSION_SECONDS });
    return c.redirect(`${siteUrl}${safeReturn(returnTo)}`);
  };
  const failSignIn = (c: Context) => c.redirect(`${siteUrl}/friends?entrada=fallo`);

  const app = new Hono<Env>();
  app.get('/healthz', (c) => c.text('ok'));

  const api = new Hono<Env>();
  api.use(async (c, next) => {
    // Cinturón y tirantes con SameSite=Lax: los cambios solo se aceptan desde la propia web.
    if (!['GET', 'HEAD'].includes(c.req.method) && c.req.header('origin') !== siteUrl) {
      throw new ApiError(403, 'origin', 'Petición no permitida.');
    }
    await next();
    c.header('Cache-Control', 'private, no-store');
    c.header('X-Content-Type-Options', 'nosniff');
  });

  api.get('/auth/google', (c) => {
    const returnTo = safeReturn(c.req.query('volver'));
    if (devLogin && !google) return c.redirect(`/api/auth/dev?volver=${encodeURIComponent(returnTo)}`);
    if (!google) throw new ApiError(503, 'no_google', 'Las cuentas todavía no están abiertas.');
    const { url, pending } = google.begin(returnTo);
    setCookie(c, PENDING, Buffer.from(JSON.stringify(pending)).toString('base64url'), { ...cookie, maxAge: 600 });
    return c.redirect(url);
  });

  api.get('/auth/callback', async (c) => {
    const raw = getCookie(c, PENDING);
    deleteCookie(c, PENDING, cookie);
    const { code, state } = c.req.query();
    if (!google || !raw || !code || !state) return failSignIn(c);
    try {
      const pending = JSON.parse(Buffer.from(raw, 'base64url').toString()) as PendingLogin;
      if (!sameText(pending.state, state)) return failSignIn(c);
      return await signIn(c, await google.finish(code, pending), pending.returnTo);
    } catch (error) {
      console.error('Entrada fallida:', error instanceof Error ? error.message : 'error desconocido');
      return failSignIn(c);
    }
  });

  if (devLogin) {
    api.get('/auth/dev', (c) => {
      const as = c.req.query('como');
      const back = safeReturn(c.req.query('volver'));
      if (as) return signIn(c, `dev-${as}`, back);
      const links = ['ana', 'leo', 'sara'].map((name) => `<p><a href="?como=${name}&volver=${encodeURIComponent(back)}">Entrar como ${name}</a></p>`);
      return c.html(`<h1>Entrada de desarrollo</h1>${links.join('')}`);
    });
  }

  const currentUser = async (c: Context<Env>) => {
    const token = getCookie(c, SESSION);
    const user = token ? await store.getSession(token) : null;
    return token && user ? { token, user } : null;
  };

  api.get('/me', async (c) => {
    const session = await currentUser(c);
    return c.json({ user: session && toAccount(session.user) } satisfies MeResponse);
  });

  // A partir de aquí todo exige sesión.
  const member = new Hono<Env>();
  member.use(async (c, next) => {
    const session = await currentUser(c);
    if (!session) throw new ApiError(401, 'signed_out', 'Tu sesión ha terminado. Vuelve a entrar.');
    limit(`user:${session.user.id}`, 240, 60);
    c.set('user', session.user);
    c.set('token', session.token);
    await next();
  });

  member.post('/auth/logout', async (c) => {
    const { id } = c.get('user');
    await store.deleteSession(c.get('token'), id);
    presence.leave(id);
    deleteCookie(c, SESSION, cookie);
    return c.json({ ok: true });
  });
  member.delete('/me', async (c) => {
    const user = c.get('user');
    await store.deleteUser(user);
    presence.leave(user.id);
    deleteCookie(c, SESSION, cookie);
    return c.json({ ok: true });
  });

  member.get('/progress', async (c) => c.json(await store.getProgress(c.get('user').id)));
  member.put('/progress', bodyLimit({
    maxSize: PROGRESS_LIMIT,
    onError: () => { throw new ApiError(413, 'too_big', 'Hay demasiados datos para guardar.'); },
  }), async (c) => {
    const body = await readJson(c);
    if (!Number.isInteger(body.rev) || typeof body.data !== 'object' || body.data === null) throw badRequest();
    const rev = await store.saveProgress(c.get('user').id, Number(body.rev), body.data);
    if (rev === null) throw new ApiError(409, 'stale', 'Hay datos más recientes de otro dispositivo.');
    return c.json({ rev });
  });

  const small = bodyLimit({ maxSize: 4096, onError: () => { throw badRequest(); } });
  member.post('/presence', small, async (c) => {
    const { gameId } = await readJson(c);
    const valid = typeof gameId === 'string' && /^[a-z0-9-]{1,60}$/.test(gameId);
    await presence.beat(c.get('user').id, valid ? gameId : null);
    return c.json({ ok: true });
  });

  member.get('/friends', async (c) => c.json(await friends.list(c.get('user').id)));
  member.post('/friends/requests', small, async (c) => {
    const { id } = c.get('user');
    limit(`request:${id}`, 30, 3600);
    const body = await readJson(c);
    const code = typeof body.code === 'string' ? parseCode(body.code, FRIEND_CODE_LENGTH) : null;
    if (!code) throw new ApiError(400, 'bad_code', `El código tiene ${FRIEND_CODE_LENGTH} letras y números.`);
    await friends.request(id, code);
    return c.json(await friends.list(id));
  });

  type Action = (me: string, other: string) => Promise<void>;
  const action = (run: Action) => async (c: Context<Env>) => {
    const me = c.get('user').id;
    const other = c.req.param('id') ?? '';
    if (!/^[0-9a-f-]{36}$/.test(other) || other === me) throw badRequest();
    await run(me, other);
    return c.json(await friends.list(me));
  };
  member.post('/friends/requests/:id/accept', action(friends.accept));
  member.delete('/friends/requests/:id', action(friends.reject));
  member.delete('/friends/sent/:id', action(friends.cancel));
  member.delete('/friends/:id', action(friends.remove));
  member.post('/blocks/:id', action(friends.block));
  member.delete('/blocks/:id', action(friends.unblock));

  api.route('/', member);
  app.route('/api', api);

  const fail = (c: Context, status: ApiError['status'] | 500, body: ErrorResponse) =>
    c.json(body, status, { 'Cache-Control': 'no-store' });
  app.notFound((c) => fail(c, 404, { error: 'not_found', message: 'Eso no existe.' }));
  app.onError((error, c) => {
    if (error instanceof ApiError) return fail(c, error.status, { error: error.code, message: error.message });
    console.error(error);
    return fail(c, 500, { error: 'server', message: 'Algo ha fallado en el servidor. Prueba otra vez.' });
  });
  return app;
}

const badRequest = () => new ApiError(400, 'bad_request', 'Petición no válida.');

async function readJson(c: Context): Promise<Record<string, unknown>> {
  const body: unknown = await c.req.json().catch(() => null);
  if (typeof body !== 'object' || body === null || Array.isArray(body)) throw badRequest();
  return body as Record<string, unknown>;
}
