import { ChallengeBuilder } from '@/components/ChallengeBuilder';
import { Section } from '@/components/Section';
import { FriendList } from '@/components/friends/FriendList';
import { FriendRequests } from '@/components/friends/FriendRequests';
import { Leaderboard } from '@/components/friends/Leaderboard';
import { socialService, useSocial } from '@/platform/social/useSocial';

const NEXT = [
  { title: 'Cuentas y amigos de verdad', text: 'Tu perfil en cualquier dispositivo, solicitudes reales y quién está conectado.' },
  { title: 'Rankings compartidos', text: 'Marcas comprobadas en el servidor, sin trampas, entre tu grupo de amigos.' },
  { title: 'Salas privadas', text: 'Un código de seis caracteres y a jugar la misma partida a la vez.' },
];

export function FriendsPage() {
  const social = useSocial();
  return (
    <div className="page">
      <header className="page__header">
        <h1>Replayzy Friends</h1>
        <p>Jugar está bien. Ganarle a alguien que conoces está mejor.</p>
      </header>

      <Section title="Lanza un reto" lead="Funciona ya, sin cuenta: tu marca viaja dentro del enlace y la persona que lo abra tendrá que superarla.">
        <ChallengeBuilder />
      </Section>

      <div className="demo">
        <div className="demo__banner" role="note">
          <span className="tag">Demo</span>
          {socialService.mode === 'demo' && (
            <p><strong>Lo que ves aquí abajo es una vista previa.</strong> Estas personas no existen y nada se envía a ningún sitio. Solo tus propias marcas son reales.</p>
          )}
        </div>
        <div className="demo__columns">
          <Section title={`Amigos (${social.friends.length})`}><FriendList friends={social.friends} /></Section>
          <Section title={`Solicitudes (${social.requests.length})`}><FriendRequests requests={social.requests} /></Section>
        </div>
        <Section title="Compara marcas"><Leaderboard friends={social.friends} /></Section>
      </div>

      <Section title="Lo siguiente">
        <ul className="next">
          {NEXT.map((item) => <li key={item.title}><h3>{item.title}</h3><p>{item.text}</p></li>)}
        </ul>
      </Section>
    </div>
  );
}
