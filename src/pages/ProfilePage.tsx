import { useState } from 'react';
import { Link } from 'react-router';
import { games } from '@/platform/registry/registry';
import { boardName, formatScore } from '@/platform/registry/score';
import { AVATARS } from '@/platform/player/avatars';
import { cleanName, NAME_MAX } from '@/platform/player/schema';
import { playerStore, usePlayer } from '@/platform/player/usePlayer';
import { ACCOUNTS_ENABLED } from '@/platform/account/api';
import { useAccount } from '@/platform/account/account';
import { AccountPanel } from '@/components/AccountPanel';
import { ConfirmButton } from '@/components/ConfirmButton';
import { Avatar } from '@/components/Avatar';
import { Section } from '@/components/Section';

export function ProfilePage() {
  const player = usePlayer();
  const { profile, settings, records, plays, favorites } = player;
  const totalPlays = Object.values(plays).reduce((sum, count) => sum + count, 0);
  const marks = games.flatMap((game) =>
    Object.entries(records[game.id] ?? {}).map(([board, record]) => ({ game, board, record })),
  );

  return (
    <div className="page">
      <header className="profile-header">
        <Avatar id={profile.avatar} size={96} />
        <div>
          <h1>{profile.name}</h1>
          <dl>
            <div><dt>Partidas</dt><dd>{totalPlays}</dd></div>
            <div><dt>Récords</dt><dd>{marks.length}</dd></div>
            <div><dt>Favoritos</dt><dd>{favorites.length}</dd></div>
          </dl>
        </div>
      </header>
      {!playerStore.isPersisted() && (
        <p className="notice" role="alert">Tu navegador no deja guardar datos: el progreso se perderá al cerrar la pestaña.</p>
      )}

      <div className="profile-columns">
        <Section title="Así te ven tus rivales">
          <NameForm key={profile.name} name={profile.name} />
          <fieldset className="avatars">
            <legend>Avatar</legend>
            {AVATARS.map((avatar) => (
              <label key={avatar.id}>
                <input type="radio" name="avatar" checked={avatar.id === profile.avatar} onChange={() => playerStore.updateProfile({ avatar: avatar.id })} />
                <Avatar id={avatar.id} size={52} />
                <span className="visually-hidden">Avatar {avatar.id}</span>
              </label>
            ))}
          </fieldset>
        </Section>

        <Section title="Récords personales">
          {marks.length === 0 ? <p className="muted">Todavía no hay ninguno. <Link to="/games">Elige un juego</Link> y estrena la lista.</p> : (
            <ul className="marks">
              {marks.map(({ game, board, record }) => (
                <li key={`${game.id}/${board}`}>
                  <img src={game.coverUrl} alt="" width={64} height={40} loading="lazy" />
                  <span><Link to={`/games/${game.slug}`}>{game.title}</Link><small>{boardName(game.score, board) || game.score.label}</small></span>
                  <strong>{formatScore(record.value, game.score.format)}</strong>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      {ACCOUNTS_ENABLED && <Section title="Cuenta"><AccountPanel /></Section>}

      <Section title="Preferencias">
        <div className="settings">
          <label><input type="checkbox" checked={!settings.muted} onChange={(event) => playerStore.updateSettings({ muted: !event.target.checked })} /> Sonido en los juegos</label>
          <label><input type="checkbox" checked={settings.motion === 'reduced'} onChange={(event) => playerStore.updateSettings({ motion: event.target.checked ? 'reduced' : 'system' })} /> Reducir animaciones y sacudidas</label>
          <label><input type="checkbox" checked={settings.calm} onChange={(event) => playerStore.updateSettings({ calm: event.target.checked })} /> Modo tranquilo: los juegos van más despacio</label>
          <ResetButton />
        </div>
        {!ACCOUNTS_ENABLED && <p className="muted">Este perfil no es una cuenta: vive solo en este navegador. Si borras los datos del sitio, desaparece.</p>}
      </Section>
    </div>
  );
}

function NameForm({ name }: { name: string }) {
  const [value, setValue] = useState(name);
  const clean = cleanName(value);
  return (
    <form className="name-form" onSubmit={(event) => { event.preventDefault(); if (clean) playerStore.updateProfile({ name: clean }); }}>
      <label htmlFor="player-name">Nombre</label>
      <div>
        <input id="player-name" type="text" value={value} maxLength={NAME_MAX} autoComplete="nickname" onChange={(event) => setValue(event.target.value)} aria-describedby="player-name-help" />
        <button type="submit" className="button button--primary" disabled={!clean || clean === name}>Guardar</button>
      </div>
      <p id="player-name-help" className="muted">Hasta {NAME_MAX} caracteres. Aparece en los retos que envías.</p>
    </form>
  );
}

function ResetButton() {
  const { status } = useAccount();
  return (
    <ConfirmButton label="Borrar mi progreso" title="¿Borrar todo tu progreso?" confirm="Borrar todo" cancel="Conservar" onConfirm={() => playerStore.reset()}>
      Se eliminarán récords, estrellas, favoritos y perfil de este navegador{status === 'signedIn' ? ' y de tu cuenta' : ''}. No se puede deshacer.
    </ConfirmButton>
  );
}
