import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Link2, UserPlus } from 'lucide-react';
import { FRIEND_CODE_LENGTH } from '@/platform/account/contract';
import { parseCode } from '@/platform/code';
import { shareLink } from '@/platform/share';
import { socialService } from '@/platform/social/useSocial';
import { useSocialAction } from './useSocialAction';

const pretty = (code: string) => `${code.slice(0, 4)} ${code.slice(4)}`;

/** Tu código para compartir y el campo para usar el de otra persona. */
export function AddFriend({ code }: { code: string }) {
  const [params, setParams] = useSearchParams();
  const [value, setValue] = useState(params.get('codigo')?.slice(0, 12) ?? '');
  const [message, setMessage] = useState('');
  const { busy, error, run } = useSocialAction();
  const valid = parseCode(value, FRIEND_CODE_LENGTH);

  const send = async () => {
    if (!valid) return;
    setMessage('');
    if (!(await run(() => socialService.sendRequest(valid)))) return;
    setValue('');
    setMessage('¡Hecho! Si aún no te había añadido, tendrá que aceptar tu solicitud.');
    if (params.has('codigo')) setParams({}, { replace: true });
  };
  const share = async () => {
    const result = await shareLink(`/friends?codigo=${code}`, 'Añádeme en Replayzy y vemos quién juega mejor.');
    setMessage({ shared: '¡Invitación enviada!', copied: 'Invitación copiada. Pégala en vuestro chat.', cancelled: '', failed: 'Tu navegador no ha dejado copiar el enlace.' }[result]);
  };

  return (
    <div className="add-friend">
      <div className="add-friend__mine">
        <span>Tu código</span>
        <strong>{pretty(code)}</strong>
        <button type="button" className="button button--primary" onClick={() => void share()}><Link2 aria-hidden size={18} /> Invitar con enlace</button>
      </div>
      <form className="name-form" onSubmit={(event) => { event.preventDefault(); void send(); }}>
        <label htmlFor="friend-code">¿Te han pasado un código?</label>
        <div>
          <input id="friend-code" type="text" value={value} maxLength={12} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="K7QM 2XRT" onChange={(event) => setValue(event.target.value)} />
          <button type="submit" className="button" disabled={!valid || busy}><UserPlus aria-hidden size={18} /> Añadir</button>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
      <p className="challenge__message" role="status">{message}</p>
    </div>
  );
}
