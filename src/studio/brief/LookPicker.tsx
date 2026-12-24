import React, { useEffect, useState } from 'react';
import { Ban, Upload } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { thumbnailPackagingApi } from '../../api/thumbnailPackaging';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import { thumbnailMediaUrl } from '../../utils/thumbnailMediaUrl';
import { cn, InfoTip, LoadError, Skeleton, Spinner } from '../ui';
import { brief as text } from '../copy/brief';
import type { References } from './useReferences';

/** Sent on the window when a look was saved. */
export const LOOKS_CHANGED = 'thumbnail-styles-changed';
const tile = 'relative grid aspect-video w-full place-items-center overflow-hidden rounded-md bg-st-well text-st-fg-3 outline outline-2 -outline-offset-1 outline-transparent transition-[outline-color,color] duration-150 hover:text-st-fg';

/** The thumbnails whose look the creator saved. */
export function useSavedLooks() {
  const account = useStudioAccount();
  const client = useQueryClient();
  const queryKey = ['thumbnail-studio', account, 'saved-looks'];
  const query = useQuery({ queryKey, queryFn: async () => { const list = await thumbnailPackagingApi.list(); return Array.isArray(list) ? list : []; }, staleTime: 60_000 });
  useEffect(() => {
    const refresh = () => { void client.invalidateQueries({ queryKey: ['thumbnail-studio', account, 'saved-looks'] }); };
    window.addEventListener(LOOKS_CHANGED, refresh);
    return () => window.removeEventListener(LOOKS_CHANGED, refresh);
  }, [client, account]);
  return query;
}

/** The look a new thumbnail copies: one saved from an earlier thumbnail, or an image from the computer. */
export function LookPicker({ references, disabled }: { references: References; disabled?: boolean }) {
  const looks = useSavedLooks();
  const [savedId, setSavedId] = useState<number>();
  const current = references.references.find((item) => item.kind === 'style');
  const off = disabled || references.busy;
  const uploading = references.uploading?.kind === 'style';
  // A saved look is shown by its own tile; any other one gets a tile of its own.
  const own = current && !savedId;
  return (
    <fieldset disabled={off} className="min-w-0">
      <legend className="mb-1.5 flex items-center gap-1.5 text-ui-sm font-medium text-st-fg">{text.styleImage}<InfoTip label={text.styleImage}>{text.styleImageInfo}</InfoTip></legend>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 [[data-narrow]_&]:grid-cols-3">
        <button type="button" aria-pressed={!current} aria-label={text.styleImageNone} title={text.styleImageNone} onClick={() => { setSavedId(undefined); if (current) references.remove('style', current.id); }} className={cn(tile, !current && 'text-st-fg outline-st-fg')}>
          <span className="flex flex-col items-center gap-1 text-ui-xs font-medium"><Ban aria-hidden="true" className="size-4" />{text.styleImageNone}</span>
        </button>
        <label className={cn(tile, 'cursor-pointer has-[:focus-visible]:outline-st-focus', off && 'pointer-events-none opacity-50')} title={text.uploadStyle}>
          <input type="file" aria-label={text.uploadStyle} accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => { setSavedId(undefined); references.add('style', Array.from(event.target.files || [])); event.target.value = ''; }} />
          {uploading ? <Spinner /> : <span className="flex flex-col items-center gap-1 text-ui-xs font-medium"><Upload aria-hidden="true" className="size-4" />{text.uploadStyleShort}</span>}
        </label>
        {own && (
          <span className={cn(tile, 'outline-st-fg')}>
            {current.asset ? <img src={thumbnailMediaUrl(current.asset.url)} alt={text.kinds.style} className="absolute inset-0 size-full object-cover" /> : <Spinner />}
          </span>
        )}
        {looks.data?.map((look) => (
          <button
            key={look.id}
            type="button"
            aria-label={look.name}
            title={look.name}
            aria-pressed={Boolean(current) && savedId === look.id}
            onClick={() => references.useSavedStyle(look.id, () => setSavedId(look.id))}
            className={cn(tile, current && savedId === look.id && 'outline-st-fg')}
          >
            <img src={thumbnailMediaUrl(look.imageUrl)} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
          </button>
        ))}
        {looks.isPending && <Skeleton className="aspect-video w-full" />}
      </div>
      {looks.isError && <LoadError className="mt-2" onRetry={() => { void looks.refetch(); }} retrying={looks.isFetching}>{text.looksFailed}</LoadError>}
    </fieldset>
  );
}
