import { createHash, randomBytes } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { JWTVerifyGetKey } from 'jose';

/** Entrada con Google: código de autorización + PKCE. Solo se pide `openid`: ni email ni nombre. */
const AUTHORIZE = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN = 'https://oauth2.googleapis.com/token';
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

export interface PendingLogin {
  state: string;
  nonce: string;
  verifier: string;
  returnTo: string;
}

interface Options {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  request?: typeof fetch;
  keySet?: JWTVerifyGetKey;
}

const random = () => randomBytes(32).toString('base64url');

export function createGoogle({ clientId, clientSecret, redirectUri, request = fetch, keySet }: Options) {
  const jwks = keySet ?? createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
  return {
    begin(returnTo: string): { url: string; pending: PendingLogin } {
      const pending = { state: random(), nonce: random(), verifier: random(), returnTo };
      const params = new URLSearchParams({
        client_id: clientId, redirect_uri: redirectUri, response_type: 'code', scope: 'openid',
        state: pending.state, nonce: pending.nonce, prompt: 'select_account',
        code_challenge: createHash('sha256').update(pending.verifier).digest('base64url'), code_challenge_method: 'S256',
      });
      return { url: `${AUTHORIZE}?${params}`, pending };
    },

    /** Devuelve el identificador de la persona, o lanza si algo no cuadra. */
    async finish(code: string, pending: PendingLogin): Promise<string> {
      const response = await request(TOKEN, {
        method: 'POST',
        body: new URLSearchParams({
          code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri,
          grant_type: 'authorization_code', code_verifier: pending.verifier,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error(`Google rechazó el código (${response.status})`);
      const { id_token: idToken } = (await response.json()) as { id_token?: string };
      if (!idToken) throw new Error('Google no devolvió id_token');
      const { payload } = await jwtVerify(idToken, jwks, { issuer: ISSUERS, audience: clientId });
      if (payload.nonce !== pending.nonce || !payload.sub) throw new Error('El id_token no corresponde a esta entrada');
      return payload.sub;
    },
  };
}

export type Google = ReturnType<typeof createGoogle>;
