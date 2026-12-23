import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import type { DraftWorkspaceApi, WorkspaceDraft } from '../../../hooks/useDraftWorkspace';
import { ADD_VIDEOS } from '../nav';

/** The address of a draft, once the server gave it an id. */
export const draftAddress = ({ record }: WorkspaceDraft) => (record.draftId ? `${ADD_VIDEOS}/${encodeURIComponent(record.draftId)}` : null);

/**
 * Which draft is open. The address decides: `/creator-hub/uploads/:draftId` opens that draft, the
 * bare address opens none. So a link, a bookmark and the browser's Back always win over what was
 * open before. Only a video added a moment ago has no id yet: it is open here first, then gets
 * its address.
 */
export function useOpenDraft({ items, hydrated, open: load }: DraftWorkspaceApi) {
  const { draftId } = useParams<{ draftId?: string }>();
  const { search } = useLocation();
  const navigate = useNavigate();
  const [freshKey, setFreshKey] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const draft = (draftId ? items.find((item) => item.record.draftId === draftId) : items.find((item) => item.key === freshKey)) ?? null;

  // The list holds the latest drafts only: an older one, or one hidden from the list, is asked for.
  useEffect(() => {
    if (!draftId || !hydrated) return undefined;
    let left = false;
    setMissing(false);
    void load(draftId).then((key) => { if (!left) setMissing(key === null); });
    return () => { left = true; };
  }, [draftId, hydrated, load, attempt]);

  // The new video has its id: it gets its address, and keeps the step that is open.
  const freshId = freshKey && !draftId ? draft?.record.draftId : null;
  useEffect(() => {
    if (freshId) navigate({ pathname: `${ADD_VIDEOS}/${encodeURIComponent(freshId)}`, search });
    // Once, when the id arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [freshId]);
  useEffect(() => { if (draftId) setFreshKey(null); }, [draftId]);

  // Deleted or hidden while it was open: its address leads nowhere anymore.
  const shown = useRef<string | null>(null);
  useEffect(() => {
    if (draft) shown.current = draft.record.draftId;
    else if (draftId && shown.current === draftId) { shown.current = null; navigate(ADD_VIDEOS, { replace: true }); }
  }, [draft, draftId, navigate]);

  const open = useCallback((next: WorkspaceDraft) => {
    const address = draftAddress(next);
    if (address) { navigate(address); return; }
    setFreshKey(next.key);
    if (draftId) navigate(ADD_VIDEOS);
  }, [draftId, navigate]);
  /** A video added a moment ago: the list may not hold it yet, only its key is known. */
  const openFresh = useCallback((key: string) => {
    setFreshKey(key);
    if (draftId) navigate(ADD_VIDEOS);
  }, [draftId, navigate]);
  const close = useCallback(() => {
    setFreshKey(null);
    if (draftId) navigate(ADD_VIDEOS);
  }, [draftId, navigate]);

  return {
    draft,
    opening: draftId !== undefined && !draft && !missing,
    missing: draftId !== undefined && !draft && missing,
    open,
    openFresh,
    close,
    retry: () => setAttempt((count) => count + 1),
  };
}
