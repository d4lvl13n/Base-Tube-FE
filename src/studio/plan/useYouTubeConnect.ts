import { useState } from 'react';
import { youtubeAuthApi } from '../../api/youtubeAuth';
import { plan as copy } from '../copy/plan';

/**
 * Opens Google to connect a channel, then comes back to the channel audit (`returnTo=audit`).
 * Not `useYouTubeAuth`: that hook asks for the status on load and strips `?ytLinked` from
 * the address, which the audit page reads itself.
 */
export function useYouTubeConnect() {
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const start = async () => {
    if (starting) return;
    setError(null);
    setStarting(true);
    try {
      window.location.href = await youtubeAuthApi.startOAuth('audit');
    } catch (failure) {
      setStarting(false);
      const signedOut = (failure as { response?: { status?: number } })?.response?.status === 401;
      setError(signedOut ? copy.source.signInFirst : copy.source.failed);
    }
  };
  return { start, starting, error };
}
