import { Section } from '@/components/Section';
import { ACCOUNTS_ENABLED } from '@/platform/account/api';

const CONTACT = import.meta.env.VITE_CONTACT_EMAIL;

/** Describe lo que hace el código. Si cambia lo que se guarda en `server/store.ts`, cambia también esto. */
export function PrivacyPage() {
  return (
    <div className="page page--text">
      <header className="page__header">
        <h1>Privacidad</h1>
        <p>Qué guardamos, para qué y cómo borrarlo.</p>
      </header>
      <Section title="Si juegas sin cuenta">
        <p>Tus récords, favoritos, nombre y avatar se guardan solo en tu navegador. No nos llegan. Puedes borrarlos desde tu perfil.</p>
      </Section>
      <Section title="Si juegas una Party en línea">
        <p>El nombre y el avatar que elijas, y tus puntos, pasan por nuestro servidor y los ve quien esté en la sala. Solo se entra con el código o el enlace. No hay chat, solo reacciones. No se guarda nada: la sala desaparece al terminar.</p>
      </Section>
      {ACCOUNTS_ENABLED && (
        <>
          <Section title="Si creas una cuenta">
            <p>Entras con Google, que nos da un identificador interno: ni tu correo, ni tu nombre, ni tu foto. Además guardamos:</p>
            <ul className="bullets">
              <li>El nombre y el avatar que eliges en Replayzy. No uses tu nombre completo.</li>
              <li>Tu progreso: récords, estrellas, favoritos, historial de partidas y ajustes.</li>
              <li>Tus amistades, solicitudes y bloqueos, y la última vez que te conectaste.</li>
            </ul>
            <p>Lo usamos solo para que tu cuenta y tus amigos funcionen. No vendemos tus datos ni los usamos para la publicidad. Para crear una cuenta hay que tener 14 años o más.</p>
          </Section>
          <Section title="Quién lo ve">
            <p>Tus amigos ven tu nombre, tu avatar, tus récords, si estás conectado y a qué juegas. Quien recibe una solicitud tuya ve tu nombre y tu avatar. Nadie más.</p>
          </Section>
          <Section title="Dónde está y cuánto dura">
            <p>Los datos se guardan en Upstash y el servidor funciona en Render, que actúan como proveedores nuestros. Se conservan hasta que borras la cuenta. La sesión caduca a los 30 días.</p>
            <p>Usamos una cookie para mantener tu sesión y otra temporal mientras entras. Las de publicidad se explican más abajo.</p>
            <p>Contamos las visitas con Cloudflare Web Analytics para saber qué páginas gustan más. No usa cookies ni sirve para seguirte por otras webs.</p>
          </Section>
          <Section title="Cómo borrarlo">
            <p>En tu perfil, pulsa «Borrar mi cuenta». Se elimina al momento, también de las listas de tus amigos.{CONTACT ? <> Para ver, corregir o reclamar tus datos, escribe a <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</> : null}</p>
          </Section>
        </>
      )}
      <Section title="Publicidad">
        <p>Trabajamos con Google AdSense para mostrar anuncios. Google y otros proveedores pueden usar cookies o datos parecidos, como tu dirección IP, para elegir los anuncios según tus visitas a esta y otras webs, y para medirlos.</p>
        <p>Puedes desactivar los anuncios personalizados en la <a href="https://adssettings.google.com">configuración de anuncios de Google</a> y leer <a href="https://policies.google.com/technologies/partner-sites">cómo usa Google los datos de las webs con las que trabaja</a>.</p>
      </Section>
    </div>
  );
}
