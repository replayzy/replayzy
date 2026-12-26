import { useMemo } from 'react';
import type { GameEntry } from '../registry/types';
import type { Challenge } from '../challenge/challenge';
import { challengePath } from '../challenge/challenge';
import { formatScore, isBetter, MAIN_BOARD } from '../registry/score';
import { playerStore, usePlayer } from '../player/usePlayer';
import { shareLink } from '../share';
import type { GameSession } from './types';

/** Conecta un juego con los datos del jugador. `onStart` avisa a la página al empezar cada partida. */
export function useGameSession(game: GameEntry, challenge: Challenge | null, invite: string | null, onStart: () => void): GameSession {
  const { profile, settings } = usePlayer();
  const { muted, calm, motion } = settings;
  const { name, avatar } = profile;

  return useMemo<GameSession>(
    () => ({
      gameId: game.id,
      playerName: name,
      avatar,
      invite,
      showRoom(code) {
        const url = new URL(window.location.href);
        if (code) url.searchParams.set('sala', code);
        else url.searchParams.delete('sala');
        window.history.replaceState(window.history.state, '', url);
      },
      setAvatar: (next) => playerStore.updateProfile({ avatar: next }),
      setName: (next) => playerStore.updateProfile({ name: next }),
      challenge,
      muted,
      calm,
      reducedMotion: motion === 'reduced' || window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      setMuted: (next) => playerStore.updateSettings({ muted: next }),
      setCalm: (next) => playerStore.updateSettings({ calm: next }),
      immerse: onStart,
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
    [game, challenge, invite, onStart, muted, calm, motion, name, avatar],
  );
}
