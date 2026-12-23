import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useNavigationType } from 'react-router-dom';
import { useUrlState } from '../../../useUrlState';

/**
 * The saved draft is in the address (`?draft=`), so a refresh or a link comes back to it.
 * Another draft, or the menu's link to a new pass, starts over: `round` changes, and the page
 * is made again. `own` says that the draft was just saved from what is on screen.
 */
export function useDraftAddress() {
  const [draftId, setDraftId] = useUrlState<string>('draft', '');
  const navigation = useNavigationType();
  const current = useRef(draftId);
  const [round, setRound] = useState(0);

  useLayoutEffect(() => {
    if (draftId === current.current) return;
    // Back, to an entry from before the draft was saved: it is still the same pass.
    if (!draftId && navigation === 'POP') { setDraftId(current.current); return; }
    current.current = draftId;
    setRound((n) => n + 1);
  }, [draftId, navigation, setDraftId]);

  const own = useCallback((id: string) => {
    current.current = id;
    setDraftId(id);
  }, [setDraftId]);

  return { draftId, round, own };
}
