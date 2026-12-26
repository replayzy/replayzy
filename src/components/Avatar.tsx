import { getAvatar } from '@/platform/player/avatars';

/** Cara dibujada por código a partir del id guardado en el perfil. */
export function Avatar({ id, size = 40 }: { id: string; size?: number }) {
  const { color, eyes, mouth } = getAvatar(id);
  const ink = '#12141d';
  return (
    <svg className="avatar" width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <rect width="48" height="48" rx="15" fill={color} />
      <circle cx="13" cy="11" r="5" fill="#fff" opacity=".3" />
      {eyes === 'round' && <><circle cx="17" cy="21" r="5.5" fill="#fff" /><circle cx="31" cy="21" r="5.5" fill="#fff" /><circle cx="18" cy="21" r="2.6" fill={ink} /><circle cx="32" cy="21" r="2.6" fill={ink} /></>}
      {eyes === 'wink' && <><circle cx="17" cy="21" r="5.5" fill="#fff" /><circle cx="18" cy="21" r="2.6" fill={ink} /><path d="M26 22q5-5 10 0" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" /></>}
      {eyes === 'sleepy' && <><path d="M12 20q5 5 10 0M26 20q5 5 10 0" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" /></>}
      {eyes === 'shades' && <path d="M9 16h30v5a6 6 0 0 1-12 1l-1-2h-4l-1 2a6 6 0 0 1-12-1z" fill={ink} />}
      {eyes === 'cyclops' && <><circle cx="24" cy="20" r="8" fill="#fff" /><circle cx="25" cy="20" r="3.8" fill={ink} /></>}
      {mouth === 'smile' && <path d="M17 32q7 6 14 0" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" />}
      {mouth === 'grin' && <path d="M15 31h18q-2 8-9 8t-9-8z" fill={ink} />}
      {mouth === 'open' && <ellipse cx="24" cy="35" rx="4.5" ry="5" fill={ink} />}
    </svg>
  );
}
