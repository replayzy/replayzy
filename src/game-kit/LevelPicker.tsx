import { Lock } from 'lucide-react';
import type { ScoreRules } from '@/platform/registry/types';
import { formatScore } from '@/platform/registry/score';
import type { LevelSet } from './types';
import type { KitSave } from './progress';
import { isUnlocked } from './progress';

interface Props {
  levels: LevelSet;
  save: KitSave;
  selected: string;
  rules: ScoreRules;
  best: (board: string) => number | null;
  onSelect: (id: string) => void;
}

export function LevelPicker({ levels, save, selected, rules, best, onSelect }: Props) {
  const compact = levels.items.length > 6;
  return (
    <fieldset className="kit-levels" data-compact={compact || undefined}>
      <legend>{levels.noun}</legend>
      {levels.items.map((level, index) => {
        const unlocked = isUnlocked(levels, save, index);
        const stars = save.stars[level.id] ?? 0;
        const mark = levels.scoring === 'perLevel' ? best(level.id) : null;
        const label = `${levels.noun} ${level.name}${unlocked ? '' : ' (bloqueado)'}${levels.scoring === 'stars' && unlocked ? `, ${stars} de 3 estrellas` : ''}`;
        return (
          <button
            key={level.id}
            type="button"
            className="kit-level"
            aria-pressed={level.id === selected}
            aria-label={label}
            disabled={!unlocked}
            onClick={() => onSelect(level.id)}
          >
            <span className="kit-level__name">{unlocked ? level.name : <Lock aria-hidden size={16} />}</span>
            {levels.scoring === 'stars' && unlocked && (
              <span className="kit-level__stars" aria-hidden>
                {[1, 2, 3].map((n) => <i key={n} data-on={n <= stars || undefined}>★</i>)}
              </span>
            )}
            {!compact && level.hint && <span className="kit-level__hint">{level.hint}</span>}
            {mark !== null && <span className="kit-level__mark">{formatScore(mark, rules.format)}</span>}
          </button>
        );
      })}
    </fieldset>
  );
}
