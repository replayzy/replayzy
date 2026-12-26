import { LOGO } from './logoPaths';

/** Logotipo de Replayzy. `compact` quita la etiqueta "GAMES". */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <svg className="logo" viewBox={compact ? '212 236 1176 288' : '212 236 1176 446'} role="img" aria-label="Replayzy Games">
      <g fillRule="evenodd">
        <path fill="#1ad4f5" d={LOGO.cyan} />
        <path fill="#fff" d={LOGO.white} />
        <path fill="#ff3b5c" d={LOGO.red} />
        {!compact && <path fill="#ff3b5c" d={LOGO.tag} />}
        {!compact && <path fill="#fff" d={LOGO.games} />}
      </g>
    </svg>
  );
}
