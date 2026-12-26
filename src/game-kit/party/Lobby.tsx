import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Crown, Plus, QrCode, Send, X } from 'lucide-react';
import type { GameEntry } from '@/platform/registry/types';
import type { LocalPartyLink, PartyLink, PartyState } from '@/platform/multiplayer/partyLink';
import type { PartyPlayer, PartyRoom, PartySettings } from '@/platform/multiplayer/protocol';
import { LIMIT_OPTIONS, MAX_PLAYERS, ROUND_OPTIONS } from '@/platform/multiplayer/protocol';
import { AVATARS } from '@/platform/player/avatars';
import { cleanName, NAME_MAX } from '@/platform/player/schema';
import { shareLink } from '@/platform/share';
import { Avatar } from '@/components/Avatar';
import type { LevelSet } from '../types';
import { levelFor } from './levelFor';

interface Props {
  game: GameEntry;
  levels: LevelSet | undefined;
  link: PartyLink;
  state: PartyState;
  room: PartyRoom;
  onExit: () => void;
}

const MODES: { id: PartySettings['mode']; name: string; hint: string }[] = [
  { id: 'duelo', name: 'Duelo', hint: 'Dos en el mismo tablero. Quien gana sigue; los demás miran y esperan turno.' },
  { id: 'libre', name: 'Todos contra todos', hint: 'Todos a la vez la misma partida. Gana quien sume más puntos.' },
  { id: 'equipos', name: 'Equipos', hint: 'Rojos contra azules. Cuenta la media de cada equipo.' },
];
export const TEAM_NAMES = ['Rojos', 'Azules'] as const;
const limitName = (limit: number) => (limit === 0 ? 'Sin límite' : limit < 60 ? `${limit} s` : limit % 60 ? `${Math.floor(limit / 60)} min y medio` : `${limit / 60} min`);

/** Sala de espera: se invita, se elige a qué se juega y se empieza. */
export function Lobby({ game, levels, link, state, room, onExit }: Props) {
  const { settings, players } = room;
  const isHost = state.local || state.self === room.host;
  const set = (patch: Partial<PartySettings>) => link.act({ t: 'settings', settings: { ...settings, ...patch } });
  const ready = players.filter((player) => player.online).length;
  const modes = MODES.filter(({ id }) => (id === 'duelo' ? game.versus : id === 'equipos' ? !state.local : true));
  const local = state.local ? (link as LocalPartyLink) : null;

  return (
    <div className="kit-panel party-lobby">
      <div className="party-lobby__people">
        {local ? <h2 className="kit-title">¿Quién juega?</h2> : <Invite game={game} code={room.code} />}
        <ul className="party-players" aria-label="Jugadores">
          {players.map((player) => (
            <PlayerRow key={player.id} player={player} room={room} self={state.self} local={state.local}
              onTeam={player.id === state.self && settings.mode === 'equipos' ? () => link.act({ t: 'team' }) : null}
              onRemove={isHost && (local ? players.length > 2 : player.id !== state.self) ? () => (local ? local.remove(player.id) : link.act({ t: 'kick', id: player.id })) : null} />
          ))}
        </ul>
        {local && players.length < MAX_PLAYERS && <AddPlayer onAdd={(name) => local.add({ name, avatar: freeAvatar(players) })} />}
      </div>
      <div className="party-lobby__rules">
        {isHost ? (
          <>
            {modes.length > 1 && (
              <Options label="Modo" value={settings.mode} options={modes.map(({ id, name }) => [id, name])} onChange={(mode) => set({ mode })} />
            )}
            <p className="party-hint">{state.local && settings.mode === 'libre' ? 'Por turnos, la misma partida para todos. Gana quien sume más puntos.' : MODES.find(({ id }) => id === settings.mode)?.hint}{settings.pranks && ' Las jugarretas llenan de tinta, niebla o temblores la pantalla de otro.'}</p>
            <Options label={settings.mode === 'duelo' ? 'Duelos' : 'Rondas'} value={settings.rounds} options={ROUND_OPTIONS.map((n) => [n, String(n)])} onChange={(rounds) => set({ rounds })} />
            {settings.mode !== 'duelo' && <Options label="Tiempo" value={settings.limit} options={LIMIT_OPTIONS.map((n) => [n, limitName(n)])} onChange={(limit) => set({ limit })} />}
            {settings.mode !== 'duelo' && game.variants && (
              <Options label="Variante" value={settings.variant} options={[['', 'Clásico'], ...game.variants.map(({ id, name }): [string, string] => [id, name])]} onChange={(variant) => set({ variant })} />
            )}
            {levels && settings.mode !== 'duelo' && (
              <label className="party-select">
                <span>{levels.noun}</span>
                <select value={settings.level} onChange={(event) => set({ level: event.target.value })}>
                  <option value="">Uno distinto cada ronda</option>
                  {levels.items.map(({ id, name }, i) => <option key={id} value={id}>{name === id || name === String(i + 1) ? `${levels.noun} ${i + 1}` : `${i + 1}. ${name}`}</option>)}
                </select>
              </label>
            )}
            {!state.local && settings.mode !== 'duelo' && (
              <Options label="Jugarretas" value={settings.pranks ? 1 : 0} options={[[0, 'No'], [1, 'Sí']]} onChange={(on) => set({ pranks: on === 1 })} />
            )}
          </>
        ) : (
          <>
            <h3 className="kit-title">{MODES.find(({ id }) => id === settings.mode)?.name}</h3>
            <p className="party-hint">{MODES.find(({ id }) => id === settings.mode)?.hint}</p>
            <ul className="party-summary">
              <li>{settings.rounds} {settings.rounds === 1 ? 'ronda' : 'rondas'}</li>
              {settings.mode !== 'duelo' && <li>{limitName(settings.limit)}</li>}
              {settings.variant && <li>{game.variants?.find(({ id }) => id === settings.variant)?.name}</li>}
              {settings.pranks && <li>Con jugarretas</li>}
            </ul>
          </>
        )}
        <div className="kit-actions">
          {isHost ? (
            <button type="button" className="kit-play" disabled={ready < 2} onClick={() => link.act({ t: 'start', level: levelFor(levels, settings, 1) })}>
              {ready < 2 ? 'Falta gente' : 'Empezar'}
            </button>
          ) : <p className="kit-lead" role="status">Esperando a que empiece {players.find(({ id }) => id === room.host)?.name}</p>}
          <button type="button" className="button button--ghost" onClick={onExit}>Salir</button>
        </div>
      </div>
    </div>
  );
}

function Options<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void }) {
  return (
    <fieldset className="party-options">
      <legend>{label}</legend>
      {options.map(([id, name]) => <button key={id} type="button" className="kit-mode" aria-pressed={id === value} onClick={() => onChange(id)}>{name}</button>)}
    </fieldset>
  );
}

function Invite({ game, code }: { game: GameEntry; code: string }) {
  const path = `/games/${game.slug}?sala=${code}`;
  const [message, setMessage] = useState('');
  const [qr, setQr] = useState('');
  const share = async () => {
    const result = await shareLink(path, `Te espero en ${game.title}. Código ${code}:`, game.title);
    setMessage({ shared: '¡Invitación enviada!', copied: 'Enlace copiado: pégalo donde quieras', cancelled: '', failed: 'No se ha podido copiar. Dicta el código.' }[result]);
  };
  const toggleQr = async () => {
    if (qr) return setQr('');
    const { default: create } = await import('qrcode-generator');
    const image = create(0, 'M');
    image.addData(new URL(path, window.location.origin).href);
    image.make();
    const size = image.getModuleCount();
    let d = '';
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (image.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
    setQr(`${size}|${d}`);
  };
  const [size = '0', d = ''] = qr.split('|');
  return (
    <div className="party-invite">
      <p className="party-code" aria-label={`Código de la sala: ${[...code].join(' ')}`}>{code}</p>
      <div className="kit-actions">
        <button type="button" className="button button--primary" onClick={share}><Send aria-hidden size={18} /> Invitar</button>
        <button type="button" className="button" aria-pressed={qr !== ''} onClick={toggleQr}><QrCode aria-hidden size={18} /> QR</button>
      </div>
      {qr && <svg className="party-qr" viewBox={`-3 -3 ${Number(size) + 6} ${Number(size) + 6}`} role="img" aria-label="Código QR para entrar en la sala"><path d={d} /></svg>}
      <p className="kit-message" aria-live="polite">{message}</p>
    </div>
  );
}

interface RowProps {
  player: PartyPlayer;
  room: PartyRoom;
  self: string;
  local: boolean;
  onTeam: (() => void) | null;
  onRemove: (() => void) | null;
}

function PlayerRow({ player, room, self, local, onTeam, onRemove }: RowProps): ReactNode {
  const teams = room.settings.mode === 'equipos';
  return (
    <li data-offline={!player.online || undefined} data-team={teams ? player.team : undefined}>
      <Avatar id={player.avatar} size={40} />
      <span className="party-players__name">{player.name}{!local && player.id === self && <small> (tú)</small>}</span>
      {!local && player.id === room.host && <Crown role="img" aria-label="Ha creado la sala" size={20} />}
      {onTeam ? <button type="button" className="kit-mode" onClick={onTeam}>{TEAM_NAMES[player.team]} ⇄</button> : teams && <small>{TEAM_NAMES[player.team]}</small>}
      {onRemove && <button type="button" className="party-players__x" aria-label={`Quitar a ${player.name}`} onClick={onRemove}><X aria-hidden size={18} /></button>}
    </li>
  );
}

const freeAvatar = (players: readonly PartyPlayer[]) => (AVATARS.find(({ id }) => players.every((player) => player.avatar !== id)) ?? AVATARS[0]).id;

function AddPlayer({ onAdd }: { onAdd: (name: string) => void }) {
  const [name, setName] = useState('');
  const add = () => {
    onAdd(cleanName(name) || 'Jugador');
    setName('');
  };
  return (
    <form className="party-join" onSubmit={(event) => { event.preventDefault(); add(); }}>
      <label><span className="visually-hidden">Nombre</span><input value={name} maxLength={NAME_MAX} placeholder="Añadir a alguien" autoComplete="off" onChange={(event) => setName(event.target.value)} /></label>
      <button type="submit" className="button" aria-label="Añadir"><Plus aria-hidden size={20} /></button>
    </form>
  );
}

export function useSecondsUntil(at: number | null): number {
  const read = () => (at === null || at === Infinity ? 0 : Math.max(0, Math.ceil((at - performance.now()) / 1000)));
  const [seconds, setSeconds] = useState(read);
  useEffect(() => {
    const update = () => setSeconds(at === null || at === Infinity ? 0 : Math.max(0, Math.ceil((at - performance.now()) / 1000)));
    update();
    const timer = setInterval(update, 100);
    return () => clearInterval(timer);
  }, [at]);
  return seconds;
}
