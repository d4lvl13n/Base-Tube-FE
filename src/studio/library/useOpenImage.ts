import { useCallback, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import type { ImageId } from './images';

/** What the panel beside the image shows. */
export type ImageStep = 'actions' | 'share' | 'look' | 'delete';
interface OpenState { fromWall?: boolean; step?: ImageStep }

/** The id in the address: a number, or the version of a composition. */
export function readImageId(value: string | null): ImageId | null {
  if (!value) return null;
  if (/^\d+$/.test(value)) return Number(value);
  return /^[0-9a-f-]{36}$/i.test(value) ? value.toLowerCase() : null;
}

/**
 * The image seen up close lives in the address (`?image=123`). Opening it adds a place in the
 * history, so Back closes it; going to the next one does not.
 */
export function useOpenImage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const state = (useLocation().state ?? {}) as OpenState;
  const id = readImageId(params.get('image'));

  const latest = useRef(params);
  latest.current = params;
  const addressOf = useCallback((image: ImageId) => {
    const next = new URLSearchParams(latest.current);
    next.set('image', String(image));
    return `?${next}`;
  }, []);
  const open = useCallback((image: ImageId, step?: ImageStep) => {
    navigate({ search: addressOf(image) }, { state: { fromWall: true, step } satisfies OpenState, preventScrollReset: true });
  }, [addressOf, navigate]);
  const browse = useCallback((image: ImageId) => {
    navigate({ search: addressOf(image) }, { state: { fromWall: state.fromWall } satisfies OpenState, replace: true, preventScrollReset: true });
  }, [addressOf, navigate, state.fromWall]);
  const close = useCallback(() => {
    if (state.fromWall) { navigate(-1); return; }
    setParams((current) => { const next = new URLSearchParams(current); next.delete('image'); return next; }, { replace: true, preventScrollReset: true });
  }, [navigate, setParams, state.fromWall]);

  return { id, step: state.step ?? 'actions', addressOf, open, browse, close };
}
