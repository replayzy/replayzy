import type { PartyLink, PartyState } from './partyLink';
import { createLinkCore, roundPatch } from './partyLink';
import type { ClientMessage, Identity, PartySettings, ServerMessage } from './protocol';

/** La sala vive en el servidor de cuentas. En local, `npm run dev:api`. */
function endpoint(): string {
  const { protocol, host, hostname } = window.location;
  if (import.meta.env.VITE_PARTY_URL) return import.meta.env.VITE_PARTY_URL;
  if (hostname === 'localhost' || hostname === '127.0.0.1') return `${protocol === 'https:' ? 'wss' : 'ws'}://${host}/api/party`;
  return 'wss://replayzy-api-itex.onrender.com/api/party';
}

/** El servidor gratuito tarda hasta un minuto en despertar. */
const GIVE_UP_MS = 100_000;
const PING_MS = 25_000;
const WAKING_MS = 3000;

type Entry =
  | { kind: 'create'; game: string; order: 'asc' | 'desc'; settings: PartySettings }
  | { kind: 'join'; code: string };

/** Entra en una sala y se mantiene en ella aunque se corte la conexión. */
export function openParty(entry: Entry, who: Identity): PartyLink {
  const core = createLinkCore({ status: 'connecting', error: null, room: null, self: '', local: false, goAt: 0, endsAt: null, moves: [] });
  let socket: WebSocket | null = null;
  let code = entry.kind === 'join' ? entry.code : '';
  let key = code ? readKey(code) : '';
  let closed = false;
  let tryingSince = performance.now();
  let retry: ReturnType<typeof setTimeout> | undefined;

  const send = (message: ClientMessage) => {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
  };
  const end = (error: PartyState['error']) => {
    closed = true;
    clearTimeout(retry);
    clearTimeout(waking);
    clearInterval(ping);
    socket?.close();
    core.set({ status: 'closed', error });
  };

  const receive = (message: ServerMessage) => {
    const { room } = core.getState();
    switch (message.t) {
      case 'joined':
        clearTimeout(waking);
        code = message.room.code;
        key = message.key;
        saveKey(code, key);
        core.set({ status: 'online', self: message.id, ...roundPatch(room, message.room), moves: message.moves });
        break;
      case 'room':
        core.set(roundPatch(room, message.room));
        break;
      case 'mark':
        if (room) core.set({ room: { ...room, players: room.players.map((player) => (player.id === message.id ? { ...player, mark: message.mark } : player)) } });
        break;
      case 'move': {
        const { moves } = core.getState();
        if (message.i === moves.length) core.set({ moves: [...moves, message.move] });
        break;
      }
      case 'react': case 'prank':
        core.emit(message);
        break;
      case 'error':
        if (message.code !== 'bad_request') end(message.code);
        break;
      case 'pong':
        break;
    }
  };

  const connect = () => {
    if (closed) return;
    const next = new WebSocket(endpoint());
    socket = next;
    next.addEventListener('open', () => {
      tryingSince = 0;
      if (code) send({ t: 'join', code, ...(key ? { key } : {}), ...who });
      else if (entry.kind === 'create') send({ t: 'create', game: entry.game, order: entry.order, settings: entry.settings, ...who });
    });
    next.addEventListener('message', ({ data }) => {
      if (next === socket && !closed) receive(JSON.parse(String(data)) as ServerMessage);
    });
    next.addEventListener('close', () => {
      if (closed || next !== socket) return;
      tryingSince ||= performance.now();
      if (performance.now() - tryingSince > GIVE_UP_MS) return end('offline');
      if (core.getState().room) core.set({ status: 'lost' });
      retry = setTimeout(connect, 1500);
    });
  };

  const waking = setTimeout(() => {
    if (!core.getState().room) core.set({ status: 'waking' });
  }, WAKING_MS);
  const ping = setInterval(() => send({ t: 'ping' }), PING_MS);
  connect();

  return {
    ...core,
    act: send,
    ready() {},
    leave() {
      send({ t: 'leave' });
      saveKey(code, '');
      end(null);
    },
  };
}

/** Clave para volver al mismo sitio si se recarga la página. Solo dura lo que la pestaña. */
const storageKey = (code: string) => `replayzy:sala:${code}`;
function readKey(code: string): string {
  try {
    return sessionStorage.getItem(storageKey(code)) ?? '';
  } catch {
    return '';
  }
}
function saveKey(code: string, key: string) {
  try {
    if (key) sessionStorage.setItem(storageKey(code), key);
    else sessionStorage.removeItem(storageKey(code));
  } catch {
    // Sin almacenamiento, al recargar se entra como alguien nuevo.
  }
}
