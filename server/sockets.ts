import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import type { ServerType } from '@hono/node-server';
import type { WebSocket } from 'ws';
import { WebSocketServer } from 'ws';
import { MAX_MESSAGE } from '@/platform/multiplayer/protocol';
import type { Connection, Rooms } from './rooms';

export const PARTY_PATH = '/api/party';
const MAX_PER_IP = 40;

/** Une los WebSocket del navegador con las salas. Solo acepta conexiones de la propia web. */
export function attachSockets(server: ServerType, rooms: Rooms, origins: readonly string[]) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE });
  const alive = new WeakSet<WebSocket>();
  const perIp = new Map<string, number>();

  server.on('upgrade', (request: IncomingMessage, socket: Duplex, head: Buffer) => {
    const refuse = (status: string) => socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\n\r\n`);
    const header = (name: string) => String(request.headers[name] ?? '').split(',')[0]?.trim();
    // La primera la escribe el proxy de Render y no se puede falsear; las otras son para otros sitios.
    const ip = header('cf-connecting-ip') || header('x-forwarded-for') || request.socket.remoteAddress || '';
    if (request.url?.split('?')[0] !== PARTY_PATH) return refuse('404 Not Found');
    if (!origins.includes(request.headers.origin ?? '')) return refuse('403 Forbidden');
    if ((perIp.get(ip) ?? 0) >= MAX_PER_IP) return refuse('429 Too Many Requests');
    wss.handleUpgrade(request, socket, head, (ws) => {
      perIp.set(ip, (perIp.get(ip) ?? 0) + 1);
      alive.add(ws);
      const connection: Connection = { ip, send: (text) => ws.readyState === ws.OPEN && ws.send(text), close: () => ws.close() };
      ws.on('message', (data, binary) => {
        alive.add(ws);
        if (!binary) rooms.receive(connection, String(data));
      });
      ws.on('pong', () => alive.add(ws));
      ws.on('error', () => ws.terminate());
      ws.on('close', () => {
        const left = (perIp.get(ip) ?? 1) - 1;
        if (left > 0) perIp.set(ip, left);
        else perIp.delete(ip);
        rooms.drop(connection);
      });
    });
  });

  const clock = setInterval(() => rooms.tick(), 1000);
  const beat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!alive.has(ws)) ws.terminate();
      else {
        alive.delete(ws);
        ws.ping();
      }
    }
  }, 20_000);

  return () => {
    clearInterval(clock);
    clearInterval(beat);
    for (const ws of wss.clients) ws.close(1012);
  };
}
