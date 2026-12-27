import { localPath } from '@/i18n/lang';
import type { ShareOutcome } from './session/types';

/** Menú de compartir del sistema si existe; si no, copia el enlace. */
export async function shareLink(path: string, text: string, title = 'Replayzy'): Promise<ShareOutcome> {
  const url = new URL(localPath(path), window.location.origin).href;
  const touch = window.matchMedia('(pointer: coarse)').matches;
  if (touch && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text, url });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    return 'copied';
  } catch {
    return 'failed';
  }
}
