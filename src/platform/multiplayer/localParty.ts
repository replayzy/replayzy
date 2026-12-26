import { Party, COUNTDOWN_MS } from './party';
import type { LocalPartyLink } from './partyLink';
import { createLinkCore } from './partyLink';
import type { Identity, PartySettings, RoomAction } from './protocol';

interface Options {
  game: string;
  order: 'asc' | 'desc';
  settings: PartySettings;
  players: readonly Identity[];
}

/**
 * Party en un solo dispositivo: se juega por turnos y se va pasando. Mismas
 * reglas que en línea y sin conexión.
 */
export function createLocalParty({ game, order, settings, players }: Options): LocalPartyLink {
  // El reloj de la sala está parado: cada turno lleva su propia cuenta.
  const party = new Party({ code: '', game, order, settings, now: () => 0 });
  let nextId = 1;
  const add = (who: Identity) => party.join(String(nextId++), who);
  players.forEach(add);

  const core = createLinkCore({ status: 'online', error: null, room: party.snapshot(), self: '1', local: true, goAt: 0, endsAt: null, moves: [] });

  const refresh = () => {
    const room = party.snapshot();
    const turn = room.phase === 'playing' && !room.pair ? room.players.find((player) => player.playing && !player.mark?.done) : undefined;
    core.set({ room, self: turn?.id ?? room.host });
  };
  /** Empieza a contar el turno: se llama cuando quien juega ya tiene el móvil en la mano. */
  const ready = () => {
    const now = performance.now();
    const { settings: { limit }, pair } = party.snapshot();
    core.set({ goAt: now + COUNTDOWN_MS, endsAt: limit > 0 && !pair ? now + COUNTDOWN_MS + limit * 1000 : null });
  };
  const handOver = () => core.set({ goAt: Infinity, endsAt: null });

  return {
    ...core,
    act(action: RoomAction) {
      const { room, self } = core.getState();
      if (!room) return;
      // Manda la sala quien tiene el dispositivo; las marcas son de quien juega.
      const actor = action.t === 'mark' || action.t === 'move' ? (room.pair?.[0] ?? self) : room.host;
      const events = party.act(actor, action);
      if (action.t === 'start') {
        core.set({ moves: [] });
        // En un duelo están los dos delante: no hay nada que pasar.
        if (party.snapshot().pair) ready();
        else handOver();
      }
      if (action.t === 'mark' && action.mark.done) handOver();
      for (const event of events) if (event.t === 'move') core.set({ moves: [...core.getState().moves, event.move] });
      refresh();
    },
    ready,
    add(who) {
      if (!party.isFull) add(who);
      refresh();
    },
    remove(id) {
      party.leave(id);
      refresh();
    },
    leave() {},
  };
}
