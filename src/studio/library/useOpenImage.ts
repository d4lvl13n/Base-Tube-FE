import { useCallback, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

/** What the panel beside the image shows. */
export type ImageStep = 'actions' | 'share' | 'look' | 'delete';
interface OpenState { fromWall?: boolean; step?: ImageStep }

/**
 * The image seen up close lives in the address (`?image=123`). Opening it adds a place in the
 * history, so Back closes it; going to the next one does not.
 */
export function useOpenImage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const state = (useLocation().state ?? {}) as OpenState;
  const raw = params.get('image');
  const id = raw && /^\d+$/.test(raw) ? Number(raw) : null;

  const latest = useRef(params);
  latest.current = params;
  const addressOf = useCallback((image: number) => {
    const next = new URLSearchParams(latest.current);
    next.set('image', String(image));
    return `?${next}`;
  }, []);
  const open = useCallback((image: number, step?: ImageStep) => {
    navigate({ search: addressOf(image) }, { state: { fromWall: true, step } satisfies OpenState, preventScrollReset: true });
  }, [addressOf, navigate]);
  const browse = useCallback((image: number) => {
    navigate({ search: addressOf(image) }, { state: { fromWall: state.fromWall } satisfies OpenState, replace: true, preventScrollReset: true });
  }, [addressOf, navigate, state.fromWall]);
  const close = useCallback(() => {
    if (state.fromWall) { navigate(-1); return; }
    setParams((current) => { const next = new URLSearchParams(current); next.delete('image'); return next; }, { replace: true, preventScrollReset: true });
  }, [navigate, setParams, state.fromWall]);

  return { id, step: state.step ?? 'actions', addressOf, open, browse, close };
}
