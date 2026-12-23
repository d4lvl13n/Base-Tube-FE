import { useCallback, useEffect, useRef, useState } from 'react';
import { thumbnailStudioApi, studioError } from '../../api/thumbnailStudio';
import type { StudioErrorInfo } from '../../api/studioErrors';
import { useStudioAssets } from '../../hooks/useStudioAssets';
import type { StudioAsset } from '../../types/thumbnailStudio';
import { brief as text } from '../copy/brief';
import type { Brief } from './useBrief';

export type ReferenceKind = 'subject' | 'face' | 'logo' | 'style';
export const MAX_PHOTOS = 4;
const KEYS = { face: 'faceAssetId', logo: 'logoAssetId', style: 'styleAssetId' } as const;
const TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_BYTES = 10 * 1024 * 1024;

export interface Reference {
  kind: ReferenceKind;
  id: string;
  asset?: StudioAsset;
  failed: boolean;
  /** It comes from the channel style, not from this thumbnail. */
  inherited: boolean;
}

/** A logo the browser cannot open, or a huge one, would fail later: it is opened here first. */
async function checkLogo(file: File) {
  const url = URL.createObjectURL(file);
  try {
    await new Promise<void>((resolve, reject) => {
      const image = new Image();
      image.onload = () => (image.naturalWidth > 0 && image.naturalHeight > 0 && image.naturalWidth * image.naturalHeight <= 40_000_000 ? resolve() : reject(new Error('size')));
      image.onerror = () => reject(new Error('unreadable'));
      image.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** The images a brief uses: photos, face, logo and the look to copy. */
export function useReferences(brief: Brief, disabled = false) {
  const { value, inherited, patch, override } = brief;
  const latest = useRef(value);
  latest.current = value;
  const [uploading, setUploading] = useState<{ kind: ReferenceKind; count: number } | null>(null);
  const [error, setError] = useState<StudioErrorInfo | null>(null);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  const single = (['face', 'logo', 'style'] as const).flatMap((kind) => {
    const own = value.overrides[KEYS[kind]];
    const id = own === undefined ? inherited[KEYS[kind]] : own;
    return id ? [{ kind, id, inherited: own === undefined }] : [];
  });
  const wanted = [...value.subjectAssetIds.map((id) => ({ kind: 'subject' as const, id, inherited: false })), ...single];
  // Shared, refreshing asset reads: signed preview addresses are renewed before they expire.
  const { queries, remember } = useStudioAssets(Array.from(new Set(wanted.map((item) => item.id))));
  const ids = Array.from(new Set(wanted.map((item) => item.id)));
  const references: Reference[] = wanted.map((item) => {
    const read = queries[ids.indexOf(item.id)];
    return { ...item, asset: read?.data, failed: Boolean(read?.error) };
  });
  const loading = queries.some((read) => read.isPending);
  const busy = Boolean(uploading) || loading;

  const run = useCallback(async (kind: ReferenceKind, count: number, work: () => Promise<void>) => {
    if (uploading || disabled) return;
    setUploading({ kind, count });
    setError(null);
    try { await work(); } catch (failure) { if (mounted.current) setError(studioError(failure)); }
    finally { if (mounted.current) setUploading(null); }
  }, [uploading, disabled]);

  const refuse = (message: string) => setError({ message } as StudioErrorInfo);

  /** Uploads files and uses them. A refused file changes nothing. */
  const add = (kind: ReferenceKind, files: File[]) => {
    if (!files.length || disabled || uploading) return;
    const chosen = kind === 'subject' ? files : files.slice(0, 1);
    if (chosen.some((file) => !TYPES.includes(file.type) || !file.size || file.size > MAX_BYTES)) { refuse(text.wrongImage); return; }
    if (kind === 'subject' && value.subjectAssetIds.length + chosen.length > MAX_PHOTOS) { refuse(text.tooManyPhotos); return; }
    void run(kind, chosen.length, async () => {
      if (kind === 'logo') {
        try { await checkLogo(chosen[0]); } catch { refuse(text.unreadable); return; }
      }
      const saved: StudioAsset[] = [];
      for (const file of chosen) saved.push(await thumbnailStudioApi.upload(file, kind));
      saved.forEach(remember);
      if (!mounted.current) return;
      if (kind === 'subject') patch({ subjectAssetIds: [...latest.current.subjectAssetIds, ...saved.map((asset) => asset.id)].slice(0, MAX_PHOTOS) });
      else override({ [KEYS[kind]]: saved[0].id });
    });
  };

  /** Uses the look of a thumbnail the creator saved. */
  const useSavedStyle = (thumbnailId: number, onDone?: () => void) => {
    void run('style', 1, async () => {
      const asset = await thumbnailStudioApi.assetFromThumbnail(thumbnailId);
      remember(asset);
      if (!mounted.current) return;
      override({ styleAssetId: asset.id });
      onDone?.();
    });
  };

  const remove = (kind: ReferenceKind, id: string) => {
    if (kind === 'subject') patch({ subjectAssetIds: value.subjectAssetIds.filter((existing) => existing !== id) });
    else override({ [KEYS[kind]]: null });
  };

  /** The channel style has this image, and this thumbnail does not use it. */
  const restorable = (['face', 'logo', 'style'] as const).filter((kind) => inherited[KEYS[kind]] && value.overrides[KEYS[kind]] !== undefined);
  const restore = (kind: 'face' | 'logo' | 'style') => override({}, [KEYS[kind]]);

  return { references, add, remove, restore, restorable, useSavedStyle, uploading, loading, busy, error, previewFailed: references.some((item) => item.failed), remember };
}

export type References = ReturnType<typeof useReferences>;
