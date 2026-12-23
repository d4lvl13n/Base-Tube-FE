import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * A finished audit gets its own address (`?id=`): Back returns to the form, and a refresh
 * finds the result among the past audits. An audit that was not saved has no address.
 * Returns the id of an audit asked for by the address and not made here.
 */
export function useResultAddress(resultId: number | null | undefined, onLeave: () => void) {
  const [params, setParams] = useSearchParams();
  const id = params.get('id');
  const mine = useRef<{ id: string; seen: boolean } | null>(null);
  useEffect(() => {
    // Once the result is left, its address is a past audit like any other (Forward opens it in the history).
    if (!resultId) { mine.current = null; return; }
    const own = String(resultId);
    if (mine.current?.id !== own) {
      mine.current = { id: own, seen: false };
      setParams({ id: own }, { preventScrollReset: true });
    } else if (id === own) mine.current.seen = true;
    else if (mine.current.seen) onLeave();
  }, [resultId, id, setParams, onLeave]);
  return {
    askedFor: id && id !== mine.current?.id ? id : null,
    /** Back to an empty form, without leaving the old result one step behind. */
    clearAddress: () => setParams({}, { replace: true, preventScrollReset: true }),
  };
}
