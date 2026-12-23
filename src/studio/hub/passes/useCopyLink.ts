import { useEffect } from 'react';
import { hubPasses } from '../../copy/hubPasses';
import { toast, useCopy } from '../../ui';

/** Copies the link of a sale page from a button that has no room to say so, or that is gone by then. */
export function useCopyLink(url: string) {
  const { state, copy } = useCopy(url);
  useEffect(() => {
    if (state === 'copied') toast.success(hubPasses.linkCopied);
    if (state === 'failed') toast.error(hubPasses.copyFailed);
  }, [state]);
  return () => void copy();
}
