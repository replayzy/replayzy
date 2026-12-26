import type { GameEntry } from '@/platform/registry/types';
import { formatScore } from '@/platform/registry/score';

/** Lo que se sabe de quien juega al terminar una partida. */
export interface AwardFacts {
  /** `null` en variantes, partidas tranquilas y derrotas. */
  score: number | null;
  totalStars: number;
  wonParty: boolean;
  streak: number;
}

export interface Award {
  id: string;
  name: string;
  hint: string;
  earned(facts: AwardFacts): boolean;
}

const DAILY_STREAK = 3;

/** Los logros de un juego. El `id` se guarda: no depende del nombre. */
export function awardsOf({ awards, score }: GameEntry): Award[] {
  if (!awards) return [];
  const asc = score.order === 'asc';
  return [
    ...(awards.score ?? []).map(([goal, name], i): Award => ({
      id: `score-${i + 1}`, name, hint: asc ? `Baja de ${formatScore(goal, score.format)}` : `Llega a ${formatScore(goal, score.format)}${score.format === 'points' ? ` ${score.label.toLowerCase()}` : ''} en una partida`,
      earned: (facts) => facts.score !== null && (asc ? facts.score <= goal : facts.score >= goal),
    })),
    ...(awards.stars ?? []).map(([goal, name], i): Award => ({
      id: `stars-${i + 1}`, name, hint: `Consigue ${goal} estrellas`, earned: (facts) => facts.totalStars >= goal,
    })),
    { id: 'daily', name: awards.daily, hint: `Juega el reto del día ${DAILY_STREAK} días seguidos`, earned: (facts) => facts.streak >= DAILY_STREAK },
    { id: 'party', name: awards.party, hint: 'Gana una Party', earned: (facts) => facts.wonParty },
  ];
}
