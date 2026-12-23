import { useEffect, useState } from 'react';
import { youtubeAuthApi } from '../../../../api/youtubeAuth';

/** Opens Google to connect a channel; it comes back through `YouTubeReturnPage`. */
export function useConnectYouTube() {
  const [state, setState] = useState<'idle' | 'opening' | 'failed'>('idle');
  useEffect(() => {
    // Back from Google with the browser's Back button: the page returns exactly as it was left.
    const restored = (event: PageTransitionEvent) => { if (event.persisted) setState('idle'); };
    window.addEventListener('pageshow', restored);
    return () => window.removeEventListener('pageshow', restored);
  }, []);

  const connect = async () => {
    setState('opening');
    try {
      const address = await youtubeAuthApi.startOAuth();
      if (!address) throw new Error('no address');
      window.location.href = address;
    } catch {
      setState('failed');
    }
  };
  return { connect: () => void connect(), opening: state === 'opening', failed: state === 'failed' };
}
