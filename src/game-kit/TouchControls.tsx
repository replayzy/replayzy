import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Zap } from 'lucide-react';
import type { TouchButton } from './types';

const ICONS = { left: ArrowLeft, right: ArrowRight, up: ArrowUp, down: ArrowDown, bolt: Zap };

interface Props {
  buttons: TouchButton[];
  onAction: (action: string, source: string, down: boolean) => void;
}

/** Botones en pantalla. El CSS solo los muestra en dispositivos táctiles. */
export function TouchControls({ buttons, onAction }: Props) {
  return (
    <div className="kit-touch">
      {(['left', 'right'] as const).map((side) => (
        <div key={side} className="kit-touch__side">
          {buttons.filter((button) => button.side === side).map((button) => {
            const Icon = ICONS[button.icon];
            const release = () => onAction(button.action, `touch-${button.action}`, false);
            return (
              <button
                key={button.action}
                type="button"
                className="kit-touch__button"
                aria-label={button.label}
                onPointerDown={(event) => {
                  event.preventDefault();
                  event.currentTarget.setPointerCapture(event.pointerId);
                  onAction(button.action, `touch-${button.action}`, true);
                }}
                onPointerUp={release}
                onPointerCancel={release}
                onContextMenu={(event) => event.preventDefault()}
              >
                <Icon aria-hidden size={30} strokeWidth={3} />
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
