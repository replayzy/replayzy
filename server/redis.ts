/** Órdenes de Redis tal cual. Dos implementaciones: Upstash por HTTP y memoria para desarrollar. */
export type Command = (string | number)[];

export interface Redis {
  run(command: Command): Promise<unknown>;
  /** Varias órdenes en una transacción. */
  multi(commands: Command[]): Promise<unknown[]>;
}

export function createUpstashRedis({ url, token }: { url: string; token: string }, request: typeof fetch = fetch): Redis {
  const post = async (path: string, body: unknown): Promise<unknown> => {
    const response = await request(`${url}${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Upstash respondió ${response.status}`);
    return response.json();
  };
  const unwrap = (item: unknown) => {
    const { result, error } = item as { result?: unknown; error?: string };
    if (error) throw new Error(`Redis: ${error}`);
    return result ?? null;
  };
  return {
    run: async (command) => unwrap(await post('/', command)),
    multi: async (commands) => ((await post('/multi-exec', commands)) as unknown[]).map(unwrap),
  };
}

/** Solo las órdenes que usa `store.ts`. Se borra al parar el proceso. */
export function createMemoryRedis(now: () => number = Date.now): Redis {
  const strings = new Map<string, { value: string; expires: number }>();
  const sets = new Map<string, Set<string>>();
  const get = (key: string) => {
    const entry = strings.get(key);
    return entry && entry.expires > now() ? entry.value : null;
  };
  const execute = ([name, ...rest]: Command): unknown => {
    const [key = '', ...args] = rest.map(String);
    const set = sets.get(key) ?? new Set<string>();
    switch (name) {
      case 'GET': return get(key);
      case 'MGET': return [key, ...args].map(get);
      case 'SET': {
        if (args.includes('NX') && get(key) !== null) return null;
        const ex = args.indexOf('EX');
        strings.set(key, { value: args[0] ?? '', expires: ex > 0 ? now() + Number(args[ex + 1]) * 1000 : Infinity });
        return 'OK';
      }
      case 'DEL': return [key, ...args].filter((item) => Number(strings.delete(item)) + Number(sets.delete(item)) > 0).length;
      case 'SADD': {
        const before = set.size;
        args.forEach((item) => set.add(item));
        sets.set(key, set);
        return set.size - before;
      }
      case 'SREM': return args.filter((item) => set.delete(item)).length;
      case 'SMEMBERS': return [...set];
      case 'SISMEMBER': return Number(set.has(args[0] ?? ''));
      case 'SCARD': return set.size;
      default: throw new Error(`Orden no soportada en memoria: ${name}`);
    }
  };
  return { run: async (command) => execute(command), multi: async (commands) => commands.map(execute) };
}
