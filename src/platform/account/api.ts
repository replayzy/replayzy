import { localPath } from '@/i18n/lang';
import type { ErrorResponse } from './contract';

/** Las cuentas se activan al publicar con `VITE_ACCOUNTS=on`. Sin eso no hay lista de amigos. */
export const ACCOUNTS_ENABLED = import.meta.env.VITE_ACCOUNTS === 'on';

/** `status` 0: no se ha podido hablar con el servidor. */
export class RequestError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const OFFLINE = 'No hay conexión con el servidor. Prueba en un momento.';
/** El servidor contesta en español: aquí están sus mensajes para poder traducirlos. */
const MESSAGES: Record<string, string> = {
  no_google: 'Las cuentas todavía no están abiertas.',
  signed_out: 'Tu sesión ha terminado. Vuelve a entrar.',
  too_big: 'Hay demasiados datos para guardar.',
  stale: 'Hay datos más recientes de otro dispositivo.',
  no_request: 'Esa solicitud ya no existe.',
  unknown_code: 'No hay nadie con ese código. Revísalo.',
  self: 'Ese es tu propio código. Pásaselo a alguien.',
  pending: 'Tienes demasiadas solicitudes pendientes. Cancela alguna.',
  unknown: 'Esa persona no está en tus listas.',
  too_many: 'Demasiados intentos seguidos. Espera un poco.',
};
const FAILED = 'Algo ha fallado en el servidor. Prueba otra vez.';
const isError = (value: unknown): value is ErrorResponse =>
  typeof value === 'object' && value !== null && typeof (value as ErrorResponse).message === 'string';

/** Llamada a `/api`. La sesión viaja en una cookie que JavaScript no puede leer. */
export async function api<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown, keepalive = false): Promise<T> {
  let response: Response;
  let data: unknown;
  try {
    const content = body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
    response = await fetch(`/api${path}`, { method, keepalive, signal: AbortSignal.timeout(20_000), ...content });
    data = await response.json(); // una página HTML de "arrancando" cuenta como sin conexión
  } catch {
    throw new RequestError(0, OFFLINE);
  }
  if (response.ok) return data as T;
  if (isError(data)) throw new RequestError(response.status, Object.hasOwn(MESSAGES, data.error) ? MESSAGES[data.error]! : FAILED);
  throw new RequestError(0, OFFLINE);
}

export const signInUrl = (returnTo: string) => `/api/auth/google?volver=${encodeURIComponent(localPath(returnTo))}`;
