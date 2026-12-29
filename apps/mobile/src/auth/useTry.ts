import { useCallback, useState } from 'react';
import { Keyboard } from 'react-native';
import { authMessage } from './errors';

/** One step of an account form: it works, or it says why. */
export function useTry() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const attempt = useCallback(async (step: () => Promise<unknown>) => {
    // An answer that adds a line would push the button under the keyboard.
    Keyboard.dismiss();
    setError(null);
    setBusy(true);
    try { await step(); } catch (reason) { setError(authMessage(reason)); } finally { setBusy(false); }
  }, []);
  return { busy, error, setError, attempt };
}
