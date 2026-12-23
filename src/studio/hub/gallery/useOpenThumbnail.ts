import { useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

/** State of an address opened from the wall: closing goes back to it. */
export const FROM_WALL = { fromWall: true };

/**
 * The thumbnail seen up close lives in the address (`?thumbnail=abc`), the one its shared link
 * has. Opening it adds a place in the history, so Back closes it; going to the next one does not.
 */
export function useOpenThumbnail() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const fromWall = Boolean((state as Partial<typeof FROM_WALL> | null)?.fromWall);

  const addressOf = (id: string) => {
    const next = new URLSearchParams(params);
    next.set('thumbnail', id);
    return `?${next}`;
  };
  const browse = (id: string) => navigate({ search: addressOf(id) }, { state, replace: true, preventScrollReset: true });
  const close = useCallback(() => {
    if (fromWall) { navigate(-1); return; }
    setParams((current) => { const next = new URLSearchParams(current); next.delete('thumbnail'); return next; }, { replace: true, preventScrollReset: true });
  }, [fromWall, navigate, setParams]);

  return { id: params.get('thumbnail') || null, addressOf, browse, close };
}

/** The link to share: it opens the gallery on this thumbnail. */
export const thumbnailLink = (id: string) => `${window.location.origin}/thumbnail-gallery?thumbnail=${encodeURIComponent(id)}`;
