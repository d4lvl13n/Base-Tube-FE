import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useUploadQueueContext } from '../../../contexts/UploadQueueContext';

/** The name other pages already use in their links. */
const PARAM = 'highlight';
/** State of an address opened from the list: closing goes back to it. */
const FROM_LIST = { fromVideos: true };
/** An upload becomes a video within seconds. After a minute the creator is doing something else: nothing opens anymore. */
const WAIT_MS = 60_000;

const videoIdIn = (asked: string) => (/^\d+$/.test(asked) ? Number(asked) : null);

/**
 * The open video lives in the address (`?highlight=12`): the dashboard, the uploads and a shared
 * link open it, and Back closes it. `unsaved` says that closing would lose something: Back is then
 * undone and `onHeld` is called to ask. `onMade`: an upload has just become a video.
 */
export function useOpenVideo({ unsaved, onHeld, onMade }: { unsaved: React.RefObject<boolean>; onHeld: () => void; onMade: () => void }) {
  const [params] = useSearchParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const asked = params.get(PARAM) ?? '';
  const id = videoIdIn(asked);
  /** The panel keeps its video while it closes. Each visit starts from the saved video. */
  const [panel, setPanel] = useState({ id, visit: 0, open: id !== null });

  const go = (next: number | null, options: { state?: unknown; replace?: boolean }) => {
    const address = new URLSearchParams(params);
    if (next === null) address.delete(PARAM);
    else address.set(PARAM, String(next));
    navigate({ search: address.toString() }, { preventScrollReset: true, ...options });
  };
  const latest = useRef({ go, onHeld, onMade, state });
  latest.current = { go, onHeld, onMade, state };

  useEffect(() => {
    if (id === (panel.open ? panel.id : null)) return;
    if (panel.open && unsaved.current) {
      latest.current.go(panel.id, { state: FROM_LIST });
      latest.current.onHeld();
    } else setPanel(id === null ? { ...panel, open: false } : { id, visit: panel.visit + 1, open: true });
  }, [id, panel, unsaved]);

  // The uploads link here before the video exists, with the upload's own id.
  const { entries } = useUploadQueueContext();
  const upload = asked && id === null ? entries.find(({ uploadId, localId }) => uploadId === asked || localId === asked) : undefined;
  const made = upload?.videoId ?? null;
  const waiting = asked !== '' && id === null;
  useEffect(() => {
    if (made === null) return;
    latest.current.go(made, { replace: true });
    latest.current.onMade();
  }, [made]);
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = window.setTimeout(() => latest.current.go(null, { replace: true }), WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [waiting]);

  return {
    panel,
    open: useCallback((next: number) => latest.current.go(next, { state: FROM_LIST }), []),
    close: useCallback(() => {
      const from = latest.current.state as Partial<typeof FROM_LIST> | null;
      if (from?.fromVideos) navigate(-1);
      else latest.current.go(null, { replace: true });
    }, [navigate]),
  };
}
