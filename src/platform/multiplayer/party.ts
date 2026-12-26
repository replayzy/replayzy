import { AVATARS } from '../player/avatars';
import { cleanName, DEFAULT_NAME } from '../player/schema';
import type { Identity, Mark, PartyEvent, PartyPlayer, PartyRoom, PartySettings, RoomAction, Side } from './protocol';
import { MAX_PLAYERS } from './protocol';

export const COUNTDOWN_MS = 4000;
/** Margen para que lleguen las últimas marcas cuando se acaba el tiempo. */
const GRACE_MS = 2500;
/** Sin límite de tiempo, una ronda no puede durar para siempre. */
const LONGEST_MS = 12 * 60_000;
const AWAY_MS = 15_000;
const FORGET_MS = 3 * 60_000;
const MAX_MOVES = 400;
const PLACE_POINTS = [10, 7, 5, 4, 3, 2, 1, 1];

/** Orden de llegada: más estrellas, mejor puntuación y, si empatan, menos tiempo. */
export function compareMarks(order: 'asc' | 'desc') {
  return (a: Mark | null, b: Mark | null): number => {
    const stars = (b?.stars ?? -1) - (a?.stars ?? -1);
    if (stars !== 0) return stars;
    const [x, y] = [a?.score ?? null, b?.score ?? null];
    if (x === null || y === null) return x === y ? tie(a, b) : x === null ? 1 : -1;
    return (order === 'desc' ? y - x : x - y) || tie(a, b);
  };
}
/** El tiempo solo desempata por niveles: aguantar más o menos con los mismos puntos es un empate. */
const tie = (a: Mark | null, b: Mark | null) => (a && b && a.stars ? Math.round(a.time * 10) - Math.round(b.time * 10) : 0);

/**
 * Las reglas de una sala: quién está, qué se juega, quién gana. No sabe nada de
 * red: la usa el servidor y también el modo «en este dispositivo».
 */
export class Party {
  readonly code: string;
  readonly game: string;
  private readonly order: 'asc' | 'desc';
  private readonly now: () => number;
  private readonly seats: PartyPlayer[] = [];
  /** Quién se ha desconectado y desde cuándo. */
  private readonly away = new Map<string, number>();
  private settings: PartySettings;
  private host = '';
  private phase: PartyRoom['phase'] = 'lobby';
  private round = 0;
  private seed = 0;
  private level = '';
  private pair: [string, string] | null = null;
  private queue: string[] = [];
  private goAt = 0;
  private endAt = 0;
  private moves: unknown[] = [];

  constructor(options: { code: string; game: string; order: 'asc' | 'desc'; settings: PartySettings; now: () => number }) {
    this.code = options.code;
    this.game = options.game;
    this.order = options.order;
    this.settings = options.settings;
    this.now = options.now;
  }

  get isEmpty() {
    return this.seats.length === 0;
  }
  get isFull() {
    return this.seats.length >= MAX_PLAYERS;
  }
  has(id: string) {
    return this.seats.some((seat) => seat.id === id);
  }
  movesSoFar(): readonly unknown[] {
    return this.moves;
  }

  snapshot(): PartyRoom {
    const now = this.now();
    const playing = this.phase === 'playing';
    return {
      code: this.code, game: this.game, host: this.host, phase: this.phase, settings: this.settings, round: this.round,
      seed: this.seed, level: this.level, pair: this.pair,
      players: this.seats.map((seat) => ({ ...seat })),
      goIn: playing ? Math.max(0, this.goAt - now) : 0,
      endsIn: playing && this.settings.limit > 0 && !this.pair ? Math.max(0, this.endAt - now) : null,
    };
  }

  join(id: string, who: Identity) {
    const teams = [0, 1].map((team) => this.seats.filter((seat) => seat.team === team).length);
    const identity = this.identity(who, id);
    // Si la cara está cogida se da otra: en la partida se os distingue por ella.
    const free = AVATARS.filter(({ id: face }) => this.seats.every((seat) => seat.avatar !== face));
    if (free.length > 0 && !free.some(({ id: face }) => face === identity.avatar)) identity.avatar = free[0]!.id;
    this.seats.push({
      id, ...identity, online: true, team: teams[0]! <= teams[1]! ? 0 : 1,
      points: 0, playing: false, mark: null, place: null, gained: 0,
    });
    this.queue.push(id);
    if (!this.host) this.host = id;
  }

  /** Nombre limpio y sin repetir: «Ana», «Ana 2»... */
  private identity(who: Identity, id: string): Identity {
    const base = cleanName(who.name) || DEFAULT_NAME;
    const taken = new Set(this.seats.filter((seat) => seat.id !== id).map((seat) => seat.name));
    let name = base;
    for (let n = 2; taken.has(name); n++) name = `${base.slice(0, 13)} ${n}`;
    return { name, avatar: AVATARS.some((avatar) => avatar.id === who.avatar) ? who.avatar : AVATARS[0].id };
  }

  leave(id: string) {
    const at = this.seats.findIndex((seat) => seat.id === id);
    if (at < 0) return;
    const wasPlaying = this.phase === 'playing' && this.seats[at]!.playing;
    if (wasPlaying && this.pair?.includes(id)) this.forfeit(id);
    this.seats.splice(at, 1);
    this.away.delete(id);
    this.queue = this.queue.filter((other) => other !== id);
    if (this.host === id) this.passHost();
    if (wasPlaying) this.checkRound();
  }

  setOnline(id: string, online: boolean) {
    const seat = this.seats.find((item) => item.id === id);
    if (!seat) return;
    seat.online = online;
    if (online) this.away.delete(id);
    else this.away.set(id, this.now());
  }

  private passHost() {
    this.host = (this.seats.find((seat) => seat.online) ?? this.seats[0])?.id ?? '';
  }

  /** Se llama cada segundo. Devuelve `true` si algo ha cambiado. */
  tick(): boolean {
    const now = this.now();
    let changed = false;
    for (const seat of this.seats.filter((item) => this.away.has(item.id))) {
      const away = now - (this.away.get(seat.id) ?? now);
      if (away > FORGET_MS || (this.phase === 'lobby' && away > AWAY_MS * 2)) {
        this.leave(seat.id);
        changed = true;
      } else if (away > AWAY_MS) {
        if (this.host === seat.id && this.seats.some((item) => item.online)) {
          this.passHost();
          changed = true;
        }
        if (this.phase === 'playing' && seat.playing && !seat.mark?.done) {
          if (this.pair) this.forfeit(seat.id);
          else seat.mark = { score: null, stars: null, time: 0, ...seat.mark, done: true };
          this.checkRound();
          changed = true;
        }
      }
    }
    if (this.phase === 'playing' && now > this.endAt + GRACE_MS) {
      this.finishRound();
      changed = true;
    }
    return changed;
  }

  /** Aplica la acción de alguien. Lo que no le toca hacer se ignora. */
  act(id: string, action: RoomAction): PartyEvent[] {
    const me = this.seats.find((seat) => seat.id === id);
    if (!me) return [];
    const isHost = id === this.host;
    const room = (): PartyEvent[] => [{ t: 'room', room: this.snapshot() }];
    switch (action.t) {
      case 'settings':
        if (!isHost || this.phase === 'playing') return [];
        this.settings = action.settings;
        return room();
      case 'start':
        return isHost && this.start(action.level) ? room() : [];
      case 'mark':
        if (this.phase !== 'playing' || !me.playing || me.mark?.done) return [];
        if (this.pair && action.mark.done) {
          if (action.mark.winner === undefined) return [];
          this.settleDuel(action.mark.winner);
          return room();
        }
        me.mark = action.mark;
        if (!action.mark.done) return [{ t: 'mark', id, mark: action.mark }];
        this.checkRound();
        return room();
      case 'move':
        if (this.phase !== 'playing' || !this.pair?.includes(id) || this.moves.length >= MAX_MOVES) return [];
        this.moves.push(action.move);
        return [{ t: 'move', i: this.moves.length - 1, from: id, move: action.move }];
      case 'react':
        return [{ t: 'react', from: id, n: action.n }];
      case 'prank': {
        const target = this.seats.find((seat) => seat.id === action.to);
        const allowed = this.settings.pranks && this.phase === 'playing' && !this.pair && me.playing && target?.playing && !target.mark?.done && target !== me;
        return allowed ? [{ t: 'prank', from: id, to: action.to, n: action.n }] : [];
      }
      case 'team':
        if (this.phase === 'playing') return [];
        me.team = me.team === 0 ? 1 : 0;
        return room();
      case 'close':
        if (!isHost || this.phase !== 'playing') return [];
        this.finishRound();
        return room();
      case 'lobby':
        if (!isHost || this.phase === 'playing') return [];
        this.reset();
        return room();
      case 'kick':
        if (!isHost || action.id === id) return [];
        this.leave(action.id);
        return room();
      case 'me':
        Object.assign(me, this.identity(action, id));
        return room();
      case 'leave':
        this.leave(id);
        return room();
    }
  }

  private reset() {
    this.phase = 'lobby';
    this.round = 0;
    this.pair = null;
    for (const seat of this.seats) Object.assign(seat, { points: 0, playing: false, mark: null, place: null, gained: 0 });
  }

  private start(level: string): boolean {
    if (this.phase === 'playing') return false;
    const ready = this.seats.filter((seat) => seat.online);
    if (ready.length < 2) return false;
    if (this.phase !== 'ranking') this.reset();
    this.round += 1;
    this.phase = 'playing';
    this.level = level;
    this.seed = Math.floor(Math.random() * 2 ** 31);
    this.moves = [];
    if (this.settings.mode === 'duelo') {
      const online = this.queue.filter((id) => ready.some((seat) => seat.id === id));
      const [a, b] = [online[0]!, online[1]!];
      // Quien empieza cambia en cada ronda
      this.pair = this.round % 2 ? [a, b] : [b, a];
    } else this.pair = null;
    for (const seat of this.seats) {
      seat.playing = this.pair ? this.pair.includes(seat.id) : seat.online;
      seat.mark = null;
      seat.place = null;
      seat.gained = 0;
    }
    this.goAt = this.now() + COUNTDOWN_MS;
    this.endAt = this.goAt + (this.settings.limit > 0 && !this.pair ? this.settings.limit * 1000 : LONGEST_MS);
    return true;
  }

  private checkRound() {
    if (this.phase === 'playing' && this.seats.every((seat) => !seat.playing || seat.mark?.done)) this.finishRound();
  }

  /** Abandonar un duelo es perderlo. */
  private forfeit(id: string) {
    if (this.pair) this.settleDuel(this.pair[0] === id ? 2 : 1);
  }

  private settleDuel(winner: 0 | Side) {
    if (!this.pair) return;
    this.pair.forEach((id, i) => {
      const seat = this.seats.find((item) => item.id === id);
      if (seat) seat.mark = { score: winner === 0 ? 1 : winner === i + 1 ? 2 : 0, stars: null, time: 0, done: true, winner };
    });
    // Gana y sigue; quien pierde vuelve al final de la cola. Con empate salen los dos.
    const out = winner === 0 ? this.pair : [this.pair[winner === 1 ? 1 : 0]];
    this.queue = [...this.queue.filter((id) => !out.includes(id)), ...out];
    this.finishRound();
  }

  private finishRound() {
    if (this.phase !== 'playing') return;
    const compare = compareMarks(this.pair ? 'desc' : this.order);
    const racers = this.seats.filter((seat) => seat.playing).toSorted((a, b) => compare(a.mark, b.mark));
    racers.forEach((seat, i) => {
      const above = racers[i - 1];
      seat.place = above && compare(above.mark, seat.mark) === 0 ? above.place : i + 1;
      const scored = seat.mark !== null && (Boolean(seat.mark.score) || Boolean(seat.mark.stars));
      seat.gained = scored ? (PLACE_POINTS[seat.place! - 1] ?? 1) : 0;
      if (this.pair) seat.gained = seat.mark?.score === 2 ? 10 : seat.mark?.score === 1 ? 5 : 0;
      seat.points += seat.gained;
    });
    this.phase = this.round >= this.settings.rounds ? 'final' : 'ranking';
  }
}

/** Puntos de cada equipo: la media, para que dos contra uno sea justo. */
export function teamPoints(players: readonly Pick<PartyPlayer, 'team' | 'points'>[]): [number, number] {
  const mean = (team: 0 | 1) => {
    const mates = players.filter((player) => player.team === team);
    return mates.length ? Math.round((mates.reduce((sum, player) => sum + player.points, 0) / mates.length) * 10) / 10 : 0;
  };
  return [mean(0), mean(1)];
}
