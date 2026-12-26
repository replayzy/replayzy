import { useId, useState } from 'react';
import { Link } from 'react-router';
import { Send } from 'lucide-react';
import { socialGames } from '@/platform/registry/registry';
import { boardName, formatScore } from '@/platform/registry/score';
import { challengePath } from '@/platform/challenge/challenge';
import { usePlayer } from '@/platform/player/usePlayer';
import { shareLink } from '@/platform/share';

/** Crea un reto real con uno de tus récords. No necesita servidor: la marca viaja en el enlace. */
export function ChallengeBuilder() {
  const { records, profile } = usePlayer();
  // Primero los juegos en los que ya tienes algo que presumir.
  const games = socialGames().toSorted((a, b) => Number(b.id in records) - Number(a.id in records));
  const [gameId, setGameId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const name = useId();
  const game = games.find((item) => item.id === gameId) ?? games[0];
  if (!game) return null;

  const marks = Object.entries(records[game.id] ?? {});
  const share = async (board: string, value: number) => {
    const mark = formatScore(value, game.score.format);
    const result = await shareLink(
      challengePath(game, { score: value, board, from: profile.name }),
      `He conseguido ${mark} en ${game.title}. ¿Me superas?`,
    );
    setMessage({ shared: '¡Reto enviado!', copied: 'Enlace copiado. Pégalo en vuestro chat.', cancelled: '', failed: 'Tu navegador no ha dejado copiar el enlace.' }[result]);
  };

  return (
    <div className="challenge">
      <fieldset>
        <legend>Elige el juego</legend>
        <div className="challenge__games">
          {games.map((item) => (
            <label key={item.id} title={item.title}>
              <input type="radio" name={name} checked={item.id === game.id} onChange={() => { setGameId(item.id); setMessage(''); }} />
              <img src={item.coverUrl} alt={item.title} width={128} height={80} loading="lazy" />
            </label>
          ))}
        </div>
      </fieldset>
      <div className="challenge__send">
        <p className="challenge__game">{game.title}</p>
        {marks.length === 0 ? (
          <>
            <p>Aún no tienes marca aquí. Juega una partida y podrás retar con ella.</p>
            <Link className="button button--primary" to={`/games/${game.slug}`}>Jugar a {game.title}</Link>
          </>
        ) : (
          marks.map(([board, record]) => (
            <div key={board} className="challenge__mark">
              <span><strong>{formatScore(record.value, game.score.format)}</strong> {boardName(game.score, board)}</span>
              <button type="button" className="button button--primary" onClick={() => share(board, record.value)}><Send aria-hidden size={16} /> Retar</button>
            </div>
          ))
        )}
        <p className="challenge__message" aria-live="polite">{message}</p>
      </div>
    </div>
  );
}
