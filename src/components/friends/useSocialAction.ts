import { useState } from 'react';

/** Ejecuta una acción de amigos y muestra si está en marcha o qué ha fallado. */
export function useSocialAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (action: () => Promise<void>): Promise<boolean> => {
    setBusy(true);
    setError('');
    try {
      await action();
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No ha funcionado. Prueba otra vez.');
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}
