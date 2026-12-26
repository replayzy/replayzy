import { useMemo } from 'react';
import type { GameEntry } from '../registry/types';
import type { Challenge } from '../challenge/challenge';
import { challengePath } from '../challenge/challenge';
import { formatScore, isBetter, MAIN_BOARD } from '../registry/score';
import { playerStore, usePlayer } from '../player/usePlayer';
import { shareLink } from '../share';
import type { GameSession } from './types';

/** Conecta un juego con los datos del jugador. `onStart` avisa a la página al empezar cada partida. */
export function useGameSession(game: GameEntry, challenge: Challenge | null, onStart: () => void): GameSession {
  const { profile, settings } = usePlayer();
  const { muted, calm, motion } = settings;
  const { name } = profile;

  return useMemo<GameSession>(
    () => ({
      gameId: game.id,
      playerName: name,
      challenge,
      muted,
      calm,
      reducedMotion: motion === 'reduced' || window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      room: null,
      setMuted: (next) => playerStore.updateSettings({ muted: next }),
      setCalm: (next) => playerStore.updateSettings({ calm: next }),
      start() {
        playerStore.registerPlay(game.id);
        onStart();
      },
      best: (board = MAIN_BOARD) => playerStore.getSnapshot().records[game.id]?.[board]?.value ?? null,
      submit(score, board = MAIN_BOARD) {
        const result = playerStore.submitScore(game.id, game.score.order, score, board);
        const applies = challenge !== null && challenge.board === board;
        return { ...result, challengeBeaten: applies ? isBetter(score, challenge.score, game.score.order) : null };
      },
      readSave: () => playerStore.getSnapshot().saves[game.id],
      writeSave: (data) => playerStore.writeSave(game.id, data),
      shareChallenge(score, board = MAIN_BOARD) {
        const mark = formatScore(score, game.score.format);
        const text = `He conseguido ${mark} en ${game.title}. ¿Me superas?`;
        return shareLink(challengePath(game, { score, board, from: name }), text);
      },
    }),
    [game, challenge, onStart, muted, calm, motion, name],
  );
}
