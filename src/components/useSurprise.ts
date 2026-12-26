import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { games } from '@/platform/registry/registry';
import { usePlayer } from '@/platform/player/usePlayer';

/** Lleva a un juego al azar: primero los que no has probado, y nunca al que ya estás viendo. */
export function useSurprise() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { plays } = usePlayer();
  return useCallback(() => {
    const others = games.filter((game) => pathname !== `/games/${game.slug}`);
    const fresh = others.filter((game) => !plays[game.id]);
    const pool = fresh.length > 0 ? fresh : others;
    const game = pool[Math.floor(Math.random() * pool.length)];
    if (game) void navigate(`/games/${game.slug}`);
  }, [navigate, pathname, plays]);
}
