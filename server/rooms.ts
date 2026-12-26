import { randomBytes, timingSafeEqual } from 'node:crypto';
import { createCode } from '@/platform/code';
import { Party } from '@/platform/multiplayer/party';
import type { PartyError, ServerMessage } from '@/platform/multiplayer/protocol';
import { MAX_MESSAGE, readClientMessage } from '@/platform/multiplayer/protocol';
import { createRoomCode, parseRoomCode } from '@/platform/multiplayer/roomCode';
import { createRateLimit } from './rateLimit';

const MAX_ROOMS = 500;
/** Mensajes que puede acumular alguien y cuántos recupera por segundo. */
const BURST = 60;
const PER_SECOND = 20;

/** Lo mínimo de un WebSocket: así las pruebas no necesitan red. */
export interface Connection {
  ip: string;
  send(text: string): void;
  close(): void;
}

interface Member {
  id: string;
  key: string;
  socket: Connection | null;
}
interface Room {
  party: Party;
  members: Map<string, Member>;
}
interface Seat {
  room: Room;
  member: Member;
}

const sameKey = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/**
 * Salas en vivo. Viven en memoria y desaparecen al vaciarse: no se guarda nada
 * de nadie. Se entra sin cuenta, con el código que te pasa quien la crea.
 */
export function createRooms(now: () => number = Date.now) {
  const rooms = new Map<string, Room>();
  const seats = new Map<Connection, Seat>();
  const budget = new Map<Connection, { left: number; at: number }>();
  const limit = createRateLimit(now);

  const send = (socket: Connection, message: ServerMessage) => socket.send(JSON.stringify(message));
  const fail = (socket: Connection, code: PartyError) => send(socket, { t: 'error', code });
  const broadcast = (room: Room, message: ServerMessage) => {
    const text = JSON.stringify(message);
    for (const { socket } of room.members.values()) socket?.send(text);
  };
  const share = (room: Room) => broadcast(room, { t: 'room', room: room.party.snapshot() });

  /** Olvida a quien ya no está en la sala, y la sala si se ha quedado vacía. */
  const tidy = (room: Room) => {
    for (const member of room.members.values()) {
      if (room.party.has(member.id)) continue;
      room.members.delete(member.id);
      if (member.socket) seats.delete(member.socket);
    }
    if (room.party.isEmpty) rooms.delete(room.party.code);
  };

  const sit = (socket: Connection, room: Room, member: Member) => {
    member.socket = socket;
    seats.set(socket, { room, member });
    send(socket, { t: 'joined', id: member.id, key: member.key, room: room.party.snapshot(), moves: [...room.party.movesSoFar()] });
    share(room);
  };
  const newMember = (room: Room): Member => {
    const member: Member = { id: createCode(10), key: randomBytes(18).toString('base64url'), socket: null };
    room.members.set(member.id, member);
    return member;
  };
  const allowed = (key: string, max: number, seconds: number) => {
    try {
      limit(key, max, seconds);
      return true;
    } catch {
      return false;
    }
  };
  const spend = (socket: Connection) => {
    const at = now();
    const wallet = budget.get(socket) ?? { left: BURST, at };
    const left = Math.min(BURST, wallet.left + ((at - wallet.at) / 1000) * PER_SECOND) - 1;
    budget.set(socket, { left, at });
    return left >= 0;
  };

  return {
    count: () => rooms.size,

    receive(socket: Connection, text: string) {
      if (text.length > MAX_MESSAGE) return socket.close();
      if (!spend(socket)) return;
      const message = readClientMessage(text);
      if (!message) return fail(socket, 'bad_request');
      if (message.t === 'ping') return send(socket, { t: 'pong' });
      const seat = seats.get(socket);

      if (message.t === 'create') {
        if (seat) return fail(socket, 'bad_request');
        if (rooms.size >= MAX_ROOMS || !allowed(`create:${socket.ip}`, 40, 600)) return fail(socket, 'too_many');
        let code = createRoomCode();
        while (rooms.has(code)) code = createRoomCode();
        const room: Room = { party: new Party({ code, game: message.game, order: message.order, settings: message.settings, now }), members: new Map() };
        rooms.set(code, room);
        const member = newMember(room);
        room.party.join(member.id, message);
        return sit(socket, room, member);
      }

      if (message.t === 'join') {
        if (seat) return fail(socket, 'bad_request');
        // El código es la única llave de la sala: probarlos en serie no debe funcionar.
        if (!allowed(`join:${socket.ip}`, 80, 300)) return fail(socket, 'too_many');
        const room = rooms.get(parseRoomCode(message.code) ?? '');
        if (!room) return fail(socket, 'no_room');
        const known = message.key ? [...room.members.values()].find((member) => sameKey(member.key, message.key!)) : undefined;
        if (known) {
          if (known.socket) {
            seats.delete(known.socket);
            known.socket.close();
          }
          room.party.setOnline(known.id, true);
          return sit(socket, room, known);
        }
        if (room.party.isFull) return fail(socket, 'full');
        const member = newMember(room);
        room.party.join(member.id, message);
        return sit(socket, room, member);
      }

      if (!seat) return fail(socket, 'no_room');
      const { room, member } = seat;
      const kicked = message.t === 'kick' ? room.members.get(message.id)?.socket : null;
      for (const event of room.party.act(member.id, message)) broadcast(room, event);
      if (kicked && message.t === 'kick' && !room.party.has(message.id)) fail(kicked, 'kicked');
      tidy(room);
    },

    drop(socket: Connection) {
      budget.delete(socket);
      const seat = seats.get(socket);
      if (!seat) return;
      seats.delete(socket);
      seat.member.socket = null;
      seat.room.party.setOnline(seat.member.id, false);
      share(seat.room);
    },

    /** Cada segundo: tiempos agotados y gente que no vuelve. */
    tick() {
      for (const room of rooms.values()) {
        if (room.party.tick()) share(room);
        tidy(room);
      }
    },
  };
}
export type Rooms = ReturnType<typeof createRooms>;
