import { useCallback, useEffect, useRef, useState } from 'react';

/** A free download on one button: running, done for a moment, or why it failed. */
export function useDownload() {
  const [status, setStatus] = useState<'idle' | 'busy' | 'done'>('idle');
  const [failure, setFailure] = useState<unknown>(null);
  const mounted = useRef(true);
  const timer = useRef<number>();
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; window.clearTimeout(timer.current); }; }, []);
  const start = useCallback(async (download: () => void | Promise<void>) => {
    window.clearTimeout(timer.current);
    setStatus('busy');
    setFailure(null);
    try {
      await download();
      if (!mounted.current) return;
      setStatus('done');
      timer.current = window.setTimeout(() => setStatus('idle'), 1800);
    } catch (error) {
      if (!mounted.current) return;
      setFailure(error ?? new Error());
      setStatus('idle');
    }
  }, []);
  return { status, failure, start };
}
