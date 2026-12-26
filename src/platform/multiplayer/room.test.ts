import { expect, it, vi } from 'vitest';
import { createMemoryHub } from './memoryTransport';
import { createRoomCode, parseRoomCode } from './roomCode';
import { joinRoom } from './roomClient';

const player = (id: string) => ({ id, name: id, avatar: 'cian' });

it('dos jugadores se ven, se preparan, empiezan con la misma semilla y comparten estado', () => {
  const hub = createMemoryHub();
  const code = createRoomCode();
  const ana = joinRoom(code, player('ana'), hub.connect(code));
  const leo = joinRoom(code, player('leo'), hub.connect(code));
  const ids = (client: typeof ana) => client.getState().players.map((item) => item.id).sort();
  expect(ids(ana)).toEqual(['ana', 'leo']);
  expect(ids(leo)).toEqual(['ana', 'leo']);

  leo.setReady(true);
  expect(ana.getState().players.find((item) => item.id === 'leo')?.ready).toBe(true);
  ana.start(42);
  expect(leo.getState()).toMatchObject({ phase: 'playing', seed: 42 });

  const onState = vi.fn();
  leo.onPeerState(onState);
  ana.sendState({ x: 1 });
  expect(onState).toHaveBeenCalledWith('ana', { x: 1 });

  ana.leave();
  expect(ids(leo)).toEqual(['leo']);
});

it('los códigos de sala se validan y admiten minúsculas y guiones', () => {
  const code = createRoomCode();
  expect(parseRoomCode(`${code.slice(0, 3)}-${code.slice(3)}`.toLowerCase())).toBe(code);
  expect(parseRoomCode('ABC')).toBeNull();
  expect(parseRoomCode('AAAAAA')).toBeNull();
});
