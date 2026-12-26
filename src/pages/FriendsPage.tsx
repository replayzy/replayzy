import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { AddFriend } from '@/components/friends/AddFriend';
import { FriendList } from '@/components/friends/FriendList';
import { BlockedPeople, FriendRequests, SentRequests } from '@/components/friends/FriendRequests';
import { Leaderboard } from '@/components/friends/Leaderboard';
import { useSocialAction } from '@/components/friends/useSocialAction';
import { ChallengeBuilder } from '@/components/ChallengeBuilder';
import { Section } from '@/components/Section';
import { SignIn } from '@/components/SignIn';
import { useAccount } from '@/platform/account/account';
import { socialService, useSocial } from '@/platform/social/useSocial';

const NEXT = [
  { title: 'Cuentas y amigos de verdad', text: 'Tu perfil en cualquier dispositivo, solicitudes reales y quién está conectado.', done: socialService.mode === 'live' },
  { title: 'Rankings comprobados', text: 'Marcas que el servidor verifica, sin trampas.', done: false },
  { title: 'Salas privadas', text: 'Pulsa Party en cualquier juego, comparte el código y jugad a la vez.', done: true },
];
const REFRESH_MS = 45_000;

export function FriendsPage() {
  const live = socialService.mode === 'live';
  return (
    <div className="page">
      <header className="page__header">
        <h1>Replayzy Friends</h1>
        <p>Jugar está bien. Ganarle a alguien que conoces está mejor.</p>
      </header>

      {live && <LiveFriends />}
      <Section title="Lanza un reto" lead="Sin cuenta: tu marca viaja dentro del enlace y la persona que lo abra tendrá que superarla.">
        <ChallengeBuilder />
      </Section>
      {!live && <DemoFriends />}

      <Section title="Lo siguiente">
        <ul className="next">
          {NEXT.filter((item) => !item.done).map((item) => <li key={item.title}><h3>{item.title}</h3><p>{item.text}</p></li>)}
        </ul>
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
          <div className="demo__columns">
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

function DemoFriends() {
  const social = useSocial();
  if (!social) return null;
  return (
    <div className="demo">
      <div className="demo__banner" role="note">
        <span className="tag">Demo</span>
        <p><strong>Lo que ves aquí abajo es una vista previa.</strong> Estas personas no existen y nada se envía a ningún sitio. Solo tus propias marcas son reales.</p>
      </div>
      <div className="demo__columns">
        <Section title={`Amigos (${social.friends.length})`}><FriendList friends={social.friends} /></Section>
        <Section title={`Solicitudes (${social.requests.length})`}><FriendRequests requests={social.requests} /></Section>
      </div>
      <Section title="Compara marcas"><Leaderboard friends={social.friends} /></Section>
    </div>
  );
}
