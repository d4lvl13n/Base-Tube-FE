import { useCallback, useEffect, useState } from 'react';
import { thumbnailStudioApi as api } from '../../api/thumbnailStudio';
import { errorText } from './model';

/**
 * The image exactly as the server will save it, a moment after the last change.
 * Until it arrives the canvas shows its own drawing of the same design.
 */
export function useDesignPreview(signature: string, complete: boolean) {
  const [preview, setPreview] = useState<{ key: string; url: string }>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setError('');
    setPreview(undefined);
    if (!complete) return;
    const controller = new AbortController();
    let url: string | undefined;
    const timer = setTimeout(() => {
      api
        .previewDesign(JSON.parse(signature), controller.signal)
        .then((blob) => {
          if (controller.signal.aborted) return;
          url = URL.createObjectURL(blob);
          setPreview({ url, key: signature });
        })
        .catch((failure) => { if (!controller.signal.aborted) setError(errorText(failure)); });
    }, 650);
    return () => {
      clearTimeout(timer);
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [complete, signature, attempt]);
  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  return { url: complete && preview?.key === signature && !error ? preview.url : undefined, error, retry };
}
