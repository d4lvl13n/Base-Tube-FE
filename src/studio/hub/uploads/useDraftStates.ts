import { useEffect, useMemo, useState } from 'react';
import type { WorkspaceDraft } from '../../../hooks/useDraftWorkspace';
import type { UploadQueueApi } from '../../../hooks/useUploadQueue';
import { technicalState, type TechnicalState } from './draftStatus';

function useOnline(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
  return online;
}

/** Where each draft's file stands, by draft key. */
export function useDraftStates(items: readonly WorkspaceDraft[], { cancellingIds, heldElsewhereIds }: UploadQueueApi): ReadonlyMap<string, TechnicalState> {
  const online = useOnline();
  return useMemo(() => new Map(items.map((draft) => {
    const id = draft.entry?.localId;
    return [draft.key, technicalState(draft, { cancelling: !!id && !!cancellingIds?.has(id), heldElsewhere: !!id && !!heldElsewhereIds?.has(id), online })];
  })), [items, cancellingIds, heldElsewhereIds, online]);
}
