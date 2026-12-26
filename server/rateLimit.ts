import { ApiError } from './errors';

/** Límite por ventana fija, en memoria: frena abusos sin gastar Redis. */
export function createRateLimit(now: () => number = Date.now) {
  const hits = new Map<string, { count: number; reset: number }>();
  return (key: string, max: number, seconds: number) => {
    const at = now();
    if (hits.size > 5000) for (const [old, entry] of hits) if (entry.reset <= at) hits.delete(old);
    const entry = hits.get(key);
    const current = entry && entry.reset > at ? entry : { count: 0, reset: at + seconds * 1000 };
    current.count += 1;
    hits.set(key, current);
    if (current.count > max) throw new ApiError(429, 'too_many', 'Demasiados intentos seguidos. Espera un poco.');
  };
}
