import { useEffect, useRef, useState } from 'react';
import { thumbnailStudioApi, studioError } from '../../api/thumbnailStudio';
import { useStudioAssets } from '../../hooks/useStudioAssets';
import { defaultStudioSettings, type StudioAsset, type StudioProfileSettings } from '../../types/thumbnailStudio';
import { channelStyles as text } from '../copy/settings';
import type { StyleForm } from './useStyleForm';

export type StyleImage = 'style' | 'face' | 'logo';
const KEYS = { style: 'styleAssetId', face: 'faceAssetId', logo: 'logoAssetId' } as const;
const TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_BYTES = 10 * 1024 * 1024;

/** The face, the logo and the colors saved in the account before channel styles, laid over a form. Null when there is none. */
export function withSavedBrand(settings: StudioProfileSettings, saved: StudioProfileSettings | null | undefined): Partial<StudioProfileSettings> | null {
  if (!saved) return null;
  const colors = saved.style && JSON.stringify(saved.style) !== JSON.stringify(defaultStudioSettings().style);
  if (!colors && !saved.faceAssetId && !saved.logoAssetId) return null;
  return {
    faceAssetId: saved.faceAssetId ?? settings.faceAssetId,
    logoAssetId: saved.logoAssetId ?? settings.logoAssetId,
    ...(colors ? { style: saved.style } : {}),
  };
}

/** The three images of a channel style: what each shows, and how it is chosen. Nothing is saved before the form is. */
export function useStyleImages({ draft, patchSettings }: StyleForm) {
  const { settings } = draft;
  const ids = Array.from(new Set([settings.styleAssetId, settings.faceAssetId, settings.logoAssetId].filter((id): id is string => Boolean(id))));
  const { queries, remember } = useStudioAssets(ids);
  const [busy, setBusy] = useState<ReadonlyArray<StyleImage | 'import'>>([]);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState<string[]>([]);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  const run = async (what: StyleImage | 'import', work: () => Promise<void>) => {
    if (busy.includes(what)) return;
    setBusy((current) => [...current, what]);
    setError('');
    setNotes([]);
    try { await work(); } catch (failure) { if (mounted.current) setError(studioError(failure).message); }
    finally { if (mounted.current) setBusy((current) => current.filter((item) => item !== what)); }
  };
  const use = (kind: StyleImage, asset: StudioAsset) => {
    remember(asset);
    if (mounted.current) patchSettings({ [KEYS[kind]]: asset.id });
  };

  return {
    error,
    notes,
    busy: busy.length > 0,
    importing: busy.includes('import'),
    image: (kind: StyleImage) => {
      const id = settings[KEYS[kind]];
      const read = id ? queries[ids.indexOf(id)] : undefined;
      return { filled: Boolean(id), src: read?.data?.url, loading: Boolean(read?.isPending), busy: busy.includes(kind) };
    },
    choose: (kind: StyleImage, file: File) => {
      if (!TYPES.includes(file.type) || file.size > MAX_BYTES) { setError(text.wrongImage); return; }
      void run(kind, async () => use(kind, await thumbnailStudioApi.upload(file, kind)));
    },
    useLook: (savedId: number) => { void run('style', async () => use('style', await thumbnailStudioApi.assetFromThumbnail(savedId))); },
    remove: (kind: StyleImage) => { setError(''); patchSettings({ [KEYS[kind]]: null }); },
    importSaved: () => {
      void run('import', async () => {
        const saved = await thumbnailStudioApi.importLegacyProfile({ language: settings.language, includeFace: true, includeLogo: true });
        (saved.importedAssets ?? []).forEach(remember);
        if (!mounted.current) return;
        const found = withSavedBrand(settings, saved.settings);
        if (found) patchSettings((current) => withSavedBrand(current, saved.settings) ?? {});
        setNotes([...(saved.warnings ?? []), ...(!found && !saved.warnings?.length ? [text.importNothing] : [])]);
      });
    },
  };
}

export type StyleImages = ReturnType<typeof useStyleImages>;
