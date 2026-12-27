import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { AddFriend } from '@/components/friends/AddFriend';
import { FriendList } from '@/components/friends/FriendList';
import { BlockedPeople, FriendRequests, SentRequests } from '@/components/friends/FriendRequests';
import { Leaderboard } from '@/components/friends/Leaderboard';
import { useSocialAction } from '@/components/friends/useSocialAction';
import { ChallengeBuilder } from '@/components/ChallengeBuilder';
import { GameRow } from '@/components/GameRow';
import { Section } from '@/components/Section';
import { SignIn } from '@/components/SignIn';
import { popularGames } from '@/platform/registry/registry';
import { ACCOUNTS_ENABLED } from '@/platform/account/api';
import { useAccount } from '@/platform/account/account';
import { socialService, useSocial } from '@/platform/social/useSocial';

const STEPS = [
  { title: 'Abre un juego y pulsa Party', text: 'Está en el menú de cada juego. No hace falta cuenta.' },
  { title: 'Pasa el enlace o el código', text: 'Caben hasta ocho personas, cada una desde su móvil u ordenador.' },
  { title: 'Pulsa Empezar', text: 'Jugáis todos a la vez y al final sale quién ha ganado.' },
];
const duels = popularGames().filter((game) => game.versus);
const party = popularGames().filter((game) => !game.versus).slice(0, 10);
const REFRESH_MS = 45_000;

export function FriendsPage() {
  const account = useAccount();
  const [params] = useSearchParams();
  // Quien ya ha entrado, o llega con una invitación, viene a ver a su gente.
  const first = ACCOUNTS_ENABLED && (account.status === 'signedIn' || params.has('codigo') || params.has('entrada'));
  return (
    <div className="page">
      <header className="page__header">
        <h1>Juega con amigos</h1>
        <p>A la vez y a distancia, o pasándoos el móvil en el sofá.</p>
      </header>
      {first && <LiveFriends />}
      <ol className="steps">{STEPS.map((step) => <li key={step.title}><h2>{step.title}</h2><p>{step.text}</p></li>)}</ol>
      <GameRow title="Uno contra uno, en el mismo tablero" games={duels} category />
      <GameRow title="Para un grupo" games={party} more="/games" category />

      {ACCOUNTS_ENABLED && !first && <LiveFriends />}
      <Section title="¿No coincidís a la misma hora?" lead="Manda un reto: tu marca viaja dentro del enlace y quien lo abra tendrá que superarla.">
        <ChallengeBuilder />
      </Section>
    </div>
  );
}

function LiveFriends() {
  const account = useAccount();
  const social = useSocial();
  const [params] = useSearchParams();
  const { error, run } = useSocialAction();
  const signedIn = account.status === 'signedIn';

  useEffect(() => {
    if (!signedIn) return;
    const refresh = () => {
      if (document.visibilityState === 'visible') void run(socialService.refresh);
    };
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
    // oxlint-disable-next-line react/exhaustive-deps -- `run` solo usa setState y cambia en cada render
  }, [signedIn]);

  if (!signedIn) {
    const invite = params.get('codigo');
    const returnTo = invite && /^[\w ]{1,12}$/.test(invite) ? `/friends?codigo=${invite.replace(/ /g, '')}` : '/friends';
    return (
      <Section title={invite ? 'Te han invitado' : 'Juega con tu gente'} lead="Entra para ver quién está jugando, comparar marcas y llevar tu progreso a cualquier dispositivo.">
        {params.get('entrada') === 'fallo' && <p className="form-error" role="alert">No se ha podido entrar con Google. Prueba otra vez.</p>}
        <SignIn returnTo={returnTo} />
      </Section>
    );
  }
  return (
    <>
      <Section title="Añade a alguien"><AddFriend code={account.user.code} /></Section>
      {error && <p className="form-error" role="alert">{error}</p>}
      {social === null ? !error && <p className="muted" role="status">Cargando tu lista…</p> : (
        <>
          <div className="friends-columns">
            <Section title={`Amigos (${social.friends.length})`}><FriendList friends={social.friends} /></Section>
            <div>
              <Section title={`Solicitudes (${social.requests.length})`}><FriendRequests requests={social.requests} /></Section>
              {social.sent.length > 0 && <Section title="Enviadas"><SentRequests sent={social.sent} /></Section>}
            </div>
          </div>
          {social.friends.length > 0 && <Section title="Compara marcas"><Leaderboard friends={social.friends} /></Section>}
          {social.blocked.length > 0 && <Section title="Personas bloqueadas"><BlockedPeople blocked={social.blocked} /></Section>}
        </>
      )}
    </>
  );
}
