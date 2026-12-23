import { useCallback, useState } from 'react';
import { useStudioAssets } from '../../hooks/useStudioAssets';
import type { Size } from './geometry';

export interface Media extends Partial<Size> { url?: string; failed?: boolean }
export type MediaOf = (id: string | undefined) => Media;

/** The images on the canvas. Their addresses are signed for a few minutes and renewed while shown. */
export function useLayerMedia(ids: string[]) {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  const { queries } = useStudioAssets(unique);
  /** Images just uploaded or picked: shown at once, before their own read. */
  const [known, setKnown] = useState<Record<string, Media>>({});
  const remember = useCallback((id: string, media: Media) => setKnown((was) => ({ ...was, [id]: { ...was[id], ...media } })), []);
  const mediaOf: MediaOf = (id) => {
    if (!id) return {};
    const query = queries[unique.indexOf(id)];
    const local = known[id];
    return {
      url: query?.data?.url ?? local?.url,
      width: query?.data?.width ?? local?.width ?? undefined,
      height: query?.data?.height ?? local?.height ?? undefined,
      failed: Boolean(query?.isError) && !query?.data && !local?.url,
    };
  };
  return { mediaOf, remember };
}
