import { useState } from 'react';
import { ArrowLeft, Smartphone, Wifi } from 'lucide-react';
import type { GameEntry } from '@/platform/registry/types';
import type { GameSession } from '@/platform/session/types';
import { AVATARS } from '@/platform/player/avatars';
import { cleanName, DEFAULT_NAME, NAME_MAX } from '@/platform/player/schema';
import { createLocalParty } from '@/platform/multiplayer/localParty';
import { openParty } from '@/platform/multiplayer/onlineParty';
import type { PartyLink } from '@/platform/multiplayer/partyLink';
import type { PartySettings } from '@/platform/multiplayer/protocol';
import { parseRoomCode, ROOM_CODE_LENGTH } from '@/platform/multiplayer/roomCode';
import { Avatar } from '@/components/Avatar';
import { unlockAudio } from '../audio';
import { Backdrop } from './PartyLayer';

interface Props {
  game: GameEntry;
  session: GameSession;
  onLink: (link: PartyLink) => void;
  onExit: () => void;
}

const firstSettings = (game: GameEntry): PartySettings => ({
  mode: game.versus ? 'duelo' : 'libre', rounds: 3, level: '', variant: '', pranks: false,
  // Con niveles o contra el reloj hay un final; en los demás se puede aguantar mucho.
  limit: game.score.format === 'time' ? 0 : game.score.format === 'points' && game.score.label !== 'Estrellas' ? 90 : 180,
});

/** Antes de entrar: quién eres y dónde se juega. */
export function Setup({ game, session, onLink, onExit }: Props) {
  const invite = parseRoomCode(session.invite ?? '');
  const [name, setName] = useState(session.playerName === DEFAULT_NAME ? '' : session.playerName);
  const [typed, setTyped] = useState('');
  const [problem, setProblem] = useState('');
  const { avatar } = session;

  const me = () => {
    unlockAudio();
    const clean = cleanName(name) || DEFAULT_NAME;
    if (clean !== session.playerName) session.setName(clean);
    return { name: clean, avatar };
  };
  const nextAvatar = () => {
    const at = AVATARS.findIndex(({ id }) => id === avatar);
    session.setAvatar(AVATARS[(at + 1) % AVATARS.length]!.id);
  };
  const { order } = game.score;
  const create = () => onLink(openParty({ kind: 'create', game: game.id, order, settings: firstSettings(game) }, me()));
  const join = (code: string | null) => {
    if (code) onLink(openParty({ kind: 'join', code }, me()));
    else setProblem(`El código tiene ${ROOM_CODE_LENGTH} letras y números.`);
  };
  const local = () => {
    const first = me();
    const other = AVATARS.find(({ id }) => id !== first.avatar)!.id;
    onLink(createLocalParty({ game: game.id, order, settings: firstSettings(game), players: [first, { name: 'Jugador 2', avatar: other }] }));
  };

  return (
    <Backdrop game={game}>
      <div className="kit-panel party-setup">
        <button type="button" className="kit-round party-back" aria-label="Volver al menú" onClick={onExit}><ArrowLeft aria-hidden size={22} /></button>
        <h2 className="kit-title">{invite ? 'Te han invitado' : 'Party'}</h2>
        <div className="party-me">
          <button type="button" onClick={nextAvatar} aria-label="Cambiar de cara" title="Cambiar de cara"><Avatar id={avatar} size={64} /></button>
          <label>
            <span>Tu nombre</span>
            <input value={name} maxLength={NAME_MAX} placeholder="Un apodo, no tu nombre real" autoComplete="off" onChange={(event) => setName(event.target.value)} />
          </label>
        </div>
        {invite ? (
          <button type="button" className="kit-play" onClick={() => join(invite)}>Entrar en la sala</button>
        ) : (
          <>
            <button type="button" className="party-choice" data-main onClick={create}>
              <Wifi aria-hidden size={28} />
              <span><strong>Crear una sala</strong><small>Cada uno en su móvil, con un código para invitar</small></span>
            </button>
            <button type="button" className="party-choice" onClick={local}>
              <Smartphone aria-hidden size={28} />
              <span><strong>En este dispositivo</strong><small>{game.versus ? 'Dos personas delante del mismo tablero' : 'Por turnos, pasándolo de mano en mano'}</small></span>
            </button>
            <form className="party-join" onSubmit={(event) => { event.preventDefault(); join(parseRoomCode(typed)); }}>
              <label>
                <span>¿Tienes un código?</span>
                <input value={typed} maxLength={ROOM_CODE_LENGTH + 2} placeholder="ABC234" autoCapitalize="characters" autoComplete="off" spellCheck={false} onChange={(event) => { setTyped(event.target.value); setProblem(''); }} />
              </label>
              <button type="submit" className="button button--primary">Entrar</button>
            </form>
            <p className="kit-message" role="alert">{problem}</p>
          </>
        )}
      </div>
    </Backdrop>
  );
}
