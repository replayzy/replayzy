import { Fragment } from 'react';
import { Link } from 'react-router';

const CONTACT = import.meta.env.VITE_CONTACT_EMAIL;

/** Texto con enlaces: `[texto](/ruta)` y `{email}`, que es el correo de contacto. */
export function RichText({ children }: { children: string }) {
  return children.split(/(\[[^\]]+\]\([^)]+\)|\{email\})/).map((part, i) => {
    if (part === '{email}') return CONTACT ? <a key={i} href={`mailto:${CONTACT}`}>{CONTACT}</a> : null;
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    return link ? <Link key={i} to={link[2]!}>{link[1]}</Link> : <Fragment key={i}>{part}</Fragment>;
  });
}
