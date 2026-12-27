import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { RefObject } from 'react';
import { getAvatar } from '@/platform/player/avatars';
import type { PartyLink, PartyState } from '@/platform/multiplayer/partyLink';
import type { Mark, PartyPlayer, RoomAction } from '@/platform/multiplayer/protocol';
import type { GameResult, Rival, Scene, Side, Versus } from '../types';

/** `handoff`: hay que pasar el móvil. `hold`: cuenta atrás. `sent`: he terminado y espero. */
export type RoundStage = 'idle' | 'handoff' | 'hold' | 'live' | 'sent';

export interface PartyLaunch {
  level: string;
  seed: number;
  versus: Versus | null;
  rivals: () => Rival[];
}

const LIVE_MS = 800;
const GHOST_MS = 200;

const never = () => () => {};
export const usePartyState = (link: PartyLink | null): PartyState | null =>
  useSyncExternalStore(link?.subscribe ?? never, () => link?.getState() ?? null);

interface Options {
  link: PartyLink | null;
  state: PartyState | null;
  sceneRef: RefObject<Scene | null>;
  /** Segundos jugados. */
  clock: RefObject<number>;
  /** En juegos de estrellas los puntos de la partida no significan nada. */
  starred: boolean;
  /** En juegos contra el reloj, quien no llega a la meta no tiene marca. */
  timed: boolean;
  launch: (run: PartyLaunch) => void;
}

/** Une la sala con la partida: cuándo crearla, cuándo soltarla y qué contar a los demás. */
/** Puntos que lleva. En los juegos de estrellas, solo si además se puntúa. */
const shown = (scene: Scene | null, starred: boolean) => scene?.live?.() || (starred ? null : (scene?.live?.() ?? null));

export function usePartyRound({ link, state, sceneRef, clock, starred, timed, launch }: Options) {
  /** Ronda que ya ha pasado la cuenta atrás, y ronda que ya he terminado. */
  const [started, setStarted] = useState('');
  const [sent, setSent] = useState('');
  const applied = useRef(0);
  /** Lo último que he mandado y aún no me consta que haya llegado. */
  const unsent = useRef<{ action: RoomAction; moves: number } | null>(null);
  const tracks = useRef(new Map<string, Track>());

  const room = state?.room ?? null;
  const me = room?.players.find((player) => player.id === state?.self);
  const seated = room?.phase === 'playing' && Boolean(room.pair ? (state?.local || me) : me?.playing && !me.mark?.done);
  const key = room && seated ? `${room.round}:${room.seed}:${room.pair ? '' : state?.self}` : '';
  const goAt = state?.goAt ?? 0;
  const go = `${key}@${goAt}`;
  const stage: RoundStage = !key ? (room?.phase === 'playing' && me?.playing ? 'sent' : 'idle')
    : sent === key ? 'sent' : goAt === Infinity ? 'handoff' : started === go ? 'live' : 'hold';
  const endsAt = state?.endsAt ?? null;
  const moves = state?.moves;
  const status = state?.status;

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
    for (const player of state?.room?.players ?? []) if (player.id !== state?.self && player.mark?.ghost) follow(tracks.current, player, player.mark.ghost);
  }, [state]);
  const launchRef = useRef(launch);
  useEffect(() => {
    launchRef.current = launch;
  }, [launch]);

  const send = useCallback((action: RoomAction) => {
    unsent.current = { action, moves: stateRef.current?.moves.length ?? 0 };
    link?.act(action);
  }, [link]);

  // Ronda nueva: se crea la partida y espera quieta a la cuenta atrás.
  useEffect(() => {
    const current = stateRef.current;
    if (!key || !link || !current?.room) return;
    const { room: now, local, self } = current;
    applied.current = 0;
    unsent.current = null;
    tracks.current.clear();
    const name = (id: string | undefined) => now.players.find((player) => player.id === id)?.name ?? '';
    launchRef.current({
      level: now.level, seed: now.seed,
      versus: now.pair && {
        names: { 1: name(now.pair[0]), 2: name(now.pair[1]) },
        controls: (side: Side) => local || now.pair?.[side - 1] === self,
        send: (move) => send({ t: 'move', move }),
      },
      rivals: () => [...tracks.current.values()].map(positionOf),
    });
  }, [key, link, send]);

  useEffect(() => {
    if (!key || goAt === Infinity) return;
    const timer = setTimeout(() => setStarted(go), Math.max(0, goAt - performance.now()));
    return () => clearTimeout(timer);
  }, [key, goAt, go]);

  const markOf = useCallback((result: GameResult | null): Mark => {
    const cut = result === null;
    return {
      score: cut && timed ? null : (result?.score ?? (cut ? shown(sceneRef.current, starred) : null)),
      // A quien le pilla el tiempo a medias le cuentan los puntos que llevaba.
      stars: starred ? (result?.stars ?? (shown(sceneRef.current, starred) === null ? 0 : null)) : null,
      time: Math.round(clock.current * 100) / 100,
      done: true,
      ...(result?.winner === undefined ? {} : { winner: result.winner }),
    };
  }, [starred, timed, sceneRef, clock]);

  /** Termina mi ronda, por haber acabado o (`null`) porque se ha agotado el tiempo. */
  const finish = useCallback((result: GameResult | null) => {
    const current = stateRef.current;
    const spectator = current?.room?.pair && !current.local && !current.room.pair.includes(current.self);
    setSent(key);
    if (!spectator) send({ t: 'mark', mark: markOf(result) });
  }, [key, markOf, send]);

  const live = stage === 'live';
  useEffect(() => {
    if (!live || endsAt === null) return;
    const timer = setTimeout(() => finish(null), Math.max(0, endsAt - performance.now()));
    return () => clearTimeout(timer);
  }, [live, endsAt, finish]);

  const alone = state?.local || Boolean(room?.pair);
  useEffect(() => {
    if (!live || alone || !link) return;
    const timer = setInterval(() => {
      const scene = sceneRef.current;
      const ghost = scene?.ghost?.();
      const score = shown(scene, starred);
      link.act({ t: 'mark', mark: { score, stars: null, time: Math.round(clock.current), done: false, ...(ghost ? { ghost } : {}) } });
    }, sceneRef.current?.ghost ? GHOST_MS : LIVE_MS);
    return () => clearInterval(timer);
  }, [live, alone, link, sceneRef, clock, starred]);

  // Jugadas del duelo, en orden y sin repetir ninguna.
  useEffect(() => {
    if (!key || !moves) return;
    for (const move of moves.slice(applied.current)) sceneRef.current?.onMove?.(move);
    applied.current = Math.max(applied.current, moves.length);
  }, [key, moves, sceneRef]);

  // Al volver de un corte se repite lo que no llegó.
  useEffect(() => {
    const lost = unsent.current;
    if (status !== 'online' || !lost || !link || link.getState().local) return;
    const { room: now, self, moves: known } = link.getState();
    const mine = now?.players.find((player) => player.id === self);
    const arrived = lost.action.t === 'move' ? known.length > lost.moves : Boolean(mine?.mark?.done);
    if (now?.phase === 'playing' && !arrived) link.act(lost.action);
  }, [status, link]);

  return { stage, finish };
}

interface Track {
  rival: Rival;
  from: number[];
  to: number[];
  at: number;
}

/** Entre dos avisos, el fantasma avanza suave. */
function positionOf({ rival, from, to, at }: Track): Rival {
  const t = Math.min(1, (performance.now() - at) / GHOST_MS);
  return { ...rival, pos: to.map((value, i) => (from[i] ?? value) + (value - (from[i] ?? value)) * t) };
}

function follow(tracks: Map<string, Track>, player: PartyPlayer, ghost: number[]) {
  const known = tracks.get(player.id);
  if (known?.to === ghost) return;
  tracks.set(player.id, {
    rival: { id: player.id, name: player.name, color: getAvatar(player.avatar).color, pos: ghost },
    from: known ? positionOf(known).pos : ghost, to: ghost, at: performance.now(),
  });
}
