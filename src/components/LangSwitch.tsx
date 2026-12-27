import { useLocation } from 'react-router';
import { Languages } from 'lucide-react';
import { localPath, OTHER, rememberLang } from '@/i18n/lang';

/** Lleva a esta misma página en el otro idioma y lo recuerda para la próxima visita. */
export function LangSwitch({ className = 'lang' }: { className?: string }) {
  const { pathname, search } = useLocation();
  return (
    <a className={className} href={localPath(pathname, OTHER.lang) + search} hrefLang={OTHER.lang} lang={OTHER.lang} aria-label={OTHER.label} title={OTHER.label} onClick={() => rememberLang(OTHER.lang)}>
      <Languages aria-hidden size={20} /> <span>{OTHER.name}</span>
    </a>
  );
}
