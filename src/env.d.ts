/// <reference types="vite/client" />
declare const __SITE_URL__: string;

interface ImportMetaEnv {
  /** `on` para mostrar cuentas y amigos reales. */
  readonly VITE_ACCOUNTS?: string;
  /** Correo público para dudas de privacidad. */
  readonly VITE_CONTACT_EMAIL?: string;
  /** Otro servidor de salas (`wss://...`). */
  readonly VITE_PARTY_URL?: string;
}
