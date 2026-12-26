import { describe, expect, it } from 'vitest';
import { createRooms } from '../../../server/rooms';
import type { Connection } from '../../../server/rooms';
import { createLocalParty } from './localParty';
import { compareMarks, COUNTDOWN_MS, Party, teamPoints } from './party';
import type { ClientMessage, Mark, PartySettings, ServerMessage } from './protocol';
import { readClientMessage, readSettings } from './protocol';

const settings = (patch: Partial<PartySettings> = {}): PartySettings => ({ mode: 'libre', rounds: 3, limit: 90, level: '', variant: '', pranks: false, ...patch });
const mark = (patch: Partial<Mark> = {}): Mark => ({ score: null, stars: null, time: 10, done: true, ...patch });

function setup(patch: Partial<PartySettings> = {}, names = ['Ana', 'Leo', 'Sara']) {
  const clock = { now: 0 };
  const party = new Party({ code: 'BCDFGH', game: 'botarin', order: 'desc', settings: settings(patch), now: () => clock.now });
  names.forEach((name, i) => party.join(String(i + 1), { name, avatar: 'sol' }));
  const player = (id: string) => party.snapshot().players.find((item) => item.id === id)!;
  return { party, clock, player };
}

describe('reglas de la sala', () => {
  it('reparte puntos por puesto y corona al final', () => {
    const { party, player } = setup({ rounds: 1 });
    expect(party.act('2', { t: 'start', level: '' })).toEqual([]); // solo quien la creó
    party.act('1', { t: 'start', level: '' });
    party.act('1', { t: 'mark', mark: mark({ score: 5 }) });
    party.act('2', { t: 'mark', mark: mark({ score: 50 }) });
    party.act('2', { t: 'mark', mark: mark({ score: 9999 }) }); // ya había terminado
    expect(party.snapshot().phase).toBe('playing');
    party.act('3', { t: 'mark', mark: mark({ score: 0 }) });
    expect(party.snapshot().phase).toBe('final');
    expect([player('1').gained, player('2').gained, player('3').gained]).toEqual([7, 10, 0]);
    party.act('1', { t: 'lobby' });
    expect(player('2').points).toBe(0);
  });

  it('ordena por estrellas, puntos y tiempo', () => {
    const best = [mark({ stars: 3, time: 20 }), mark({ stars: 3, time: 30 }), mark({ stars: 1, time: 2 }), null];
    expect(best.toReversed().toSorted(compareMarks('desc'))).toEqual(best);
    expect([mark({ score: null }), mark({ score: 40 }), mark({ score: 30 })].toSorted(compareMarks('asc')).map((m) => m.score)).toEqual([30, 40, null]);
  });

  it('cierra la ronda cuando se acaba el tiempo o cuando falta quien no vuelve', () => {
    const { party, clock } = setup();
    party.act('1', { t: 'start', level: '' });
    party.act('1', { t: 'mark', mark: mark({ score: 1 }) });
    clock.now = COUNTDOWN_MS + 95_000;
    expect(party.tick()).toBe(true);
    expect(party.snapshot().phase).toBe('ranking');
    party.act('1', { t: 'start', level: '' });
    party.setOnline('1', false);
    party.act('2', { t: 'mark', mark: mark({ score: 1 }) });
    party.act('3', { t: 'mark', mark: mark({ score: 2 }) });
    clock.now += 16_000;
    party.tick();
    expect(party.snapshot()).toMatchObject({ phase: 'ranking', host: '2', round: 2 });
  });

  it('duelo: gana y sigue, e irse es perder', () => {
    const { party, player } = setup({ mode: 'duelo', rounds: 5 });
    party.act('1', { t: 'start', level: '' });
    expect(party.snapshot().pair).toEqual(['1', '2']);
    expect(party.act('3', { t: 'move', move: 1 })).toEqual([]);
    expect(party.act('1', { t: 'move', move: 4 })).toHaveLength(1);
    party.act('2', { t: 'mark', mark: mark({ winner: 2 }) });
    expect([player('1').points, player('2').points]).toEqual([0, 10]);
    party.act('1', { t: 'start', level: '' });
    expect(party.snapshot().pair).toEqual(['3', '2']);
    party.leave('3');
    expect(player('2').points).toBe(20);
  });

  it('equipos: cuenta la media', () => {
    expect(teamPoints([{ team: 0, points: 10 }, { team: 0, points: 5 }, { team: 1, points: 8 }])).toEqual([7.5, 8]);
  });

  it('no repite nombres ni acepta avatares inventados', () => {
    const { party, player } = setup({}, ['Ana', 'Ana', '<b>\u0000']);
    party.act('1', { t: 'me', name: 'Ana', avatar: 'nada' });
    expect(party.snapshot().players.map((item) => item.name)).toEqual(['Ana', 'Ana 2', 'b']);
    expect(player('1').avatar).toBe('cian');
  });
});

describe('en un solo dispositivo', () => {
  it('se juega por turnos', () => {
    const link = createLocalParty({ game: 'botarin', order: 'desc', settings: settings({ rounds: 1 }), players: [{ name: 'Ana', avatar: 'sol' }, { name: 'Leo', avatar: 'lima' }] });
    link.act({ t: 'start', level: '' });
    expect(link.getState().self).toBe('1');
    link.act({ t: 'mark', mark: mark({ score: 3 }) });
    expect(link.getState().self).toBe('2');
    link.act({ t: 'mark', mark: mark({ score: 4 }) });
    expect(link.getState().room).toMatchObject({ phase: 'final' });
  });
});

describe('servidor de salas', () => {
  function connect(rooms: ReturnType<typeof createRooms>, ip = 'x') {
    const inbox: ServerMessage[] = [];
    let open = true;
    const socket: Connection = { ip, send: (text) => void inbox.push(JSON.parse(text) as ServerMessage), close: () => { open = false; } };
    return {
      socket, inbox, isOpen: () => open,
      say: (message: ClientMessage) => rooms.receive(socket, JSON.stringify(message)),
      last: <T extends ServerMessage['t']>(t: T) => inbox.findLast((message): message is Extract<ServerMessage, { t: T }> => message.t === t),
    };
  }
  const create = { t: 'create', game: 'botarin', order: 'desc', settings: settings(), name: 'Ana', avatar: 'sol' } as const;

  it('crear, entrar, jugar, caerse y volver', () => {
    const rooms = createRooms();
    const [ana, leo] = [connect(rooms), connect(rooms)];
    ana.say(create);
    const { code } = ana.last('joined')!.room;
    leo.say({ t: 'join', code: code.toLowerCase(), name: 'Leo', avatar: 'lima' });
    expect(ana.last('room')!.room.players.map((player) => player.name)).toEqual(['Ana', 'Leo']);
    ana.say({ t: 'start', level: '3' });
    expect(leo.last('room')!.room).toMatchObject({ phase: 'playing', level: '3', round: 1 });
    leo.say({ t: 'mark', mark: mark({ score: 7, done: false }) });
    expect(ana.last('mark')!.mark.score).toBe(7);

    rooms.drop(leo.socket);
    expect(ana.last('room')!.room.players[1]!.online).toBe(false);
    const again = connect(rooms);
    again.say({ t: 'join', code, key: leo.last('joined')!.key, name: 'Leo', avatar: 'lima' });
    expect(again.last('joined')!.id).toBe(leo.last('joined')!.id);
    // Las claves son privadas: nadie recibe la de otra persona.
    expect(JSON.stringify(ana.inbox)).not.toContain(leo.last('joined')!.key);

    ana.say({ t: 'kick', id: again.last('joined')!.id });
    expect(again.last('error')).toEqual({ t: 'error', code: 'kicked' });
    ana.say({ t: 'leave' });
    expect(rooms.count()).toBe(0);
  });

  it('rechaza salas llenas o inexistentes, basura y abusos', () => {
    const rooms = createRooms(() => 0);
    const ana = connect(rooms);
    ana.say({ t: 'join', code: 'BCDFGH', name: 'Ana', avatar: 'sol' });
    expect(ana.last('error')!.code).toBe('no_room');
    ana.say(create);
    const { code } = ana.last('joined')!.room;
    const guests = Array.from({ length: 8 }, () => connect(rooms));
    for (const guest of guests) guest.say({ t: 'join', code, name: 'Leo', avatar: 'sol' });
    expect(guests[7]!.last('error')!.code).toBe('full');
    for (let i = 0; i < 200; i++) ana.say({ t: 'react', n: 1 });
    expect(guests[0]!.inbox.filter((message) => message.t === 'react').length).toBeLessThan(61);
    rooms.receive(ana.socket, 'x'.repeat(5000));
    expect(ana.isOpen()).toBe(false);
  });

  it('limpia lo que llega', () => {
    expect(readClientMessage('{')).toBeNull();
    expect(readClientMessage('{"t":"react","n":99}')).toBeNull();
    expect(readClientMessage('{"t":"mark","mark":{"score":1e99,"stars":"x","done":1}}')).toEqual({ t: 'mark', mark: { score: 1e9, stars: null, time: 0, done: false } });
    expect(readSettings({ mode: 'raro', rounds: 1000, limit: -3, level: '<x>' })).toEqual(settings());
  });
});
