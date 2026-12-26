import { Heart } from 'lucide-react';
import type { GameEntry } from '@/platform/registry/types';
import { playerStore, usePlayer } from '@/platform/player/usePlayer';

export function FavoriteButton({ game, showLabel = false }: { game: GameEntry; showLabel?: boolean }) {
  const active = usePlayer().favorites.includes(game.id);
  return (
    <button
      type="button"
      className={showLabel ? 'button' : 'icon-button favorite'}
      aria-pressed={active}
      aria-label={showLabel ? undefined : `${active ? 'Quitar de' : 'Guardar en'} favoritos: ${game.title}`}
      onClick={() => playerStore.toggleFavorite(game.id)}
    >
      <Heart aria-hidden size={18} fill={active ? 'currentColor' : 'none'} className={active ? 'favorite__on' : undefined} />
      {showLabel && (active ? 'En favoritos' : 'Favorito')}
    </button>
  );
}
