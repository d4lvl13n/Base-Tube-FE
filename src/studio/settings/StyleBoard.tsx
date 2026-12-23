import React from 'react';
import { useStudioAssets } from '../../hooks/useStudioAssets';
import type { StudioProfile } from '../../types/thumbnailStudio';
import { cn, Skeleton, Thumb } from '../ui';
import { Palette, StyleSample } from './StyleSample';

/** The shape of a board. The place of a new one has the same. */
export const boardShape = 'aspect-[16/7] w-full overflow-hidden rounded-xl';

/**
 * A channel style as its own images and colors: the look it copies (or a sample of its
 * letters), its face, its logo and its three colors.
 */
export function StyleBoard({ style, className }: { style: StudioProfile; className?: string }) {
  const { styleAssetId, faceAssetId, logoAssetId, style: design } = style.settings;
  const ids = [styleAssetId, faceAssetId, logoAssetId].filter((id): id is string => Boolean(id));
  const { queries } = useStudioAssets(Array.from(new Set(ids)));
  const read = (id: string | null) => (id ? queries[Array.from(new Set(ids)).indexOf(id)] : undefined);
  const image = (id: string | null, fit: 'cover' | 'contain' = 'cover', frame = '') => {
    const asset = read(id);
    if (!asset || asset.isError) return null;
    return asset.data?.url
      ? <Thumb src={asset.data.url} alt="" fit={fit} className={cn('aspect-auto min-h-0 flex-1 rounded-none', frame)} />
      : <Skeleton className="flex-1 rounded-none" />;
  };
  return (
    <span aria-hidden="true" className={cn('flex gap-0.5 bg-st-surface', boardShape, className)}>
      <span className="flex min-w-0 flex-1">{image(styleAssetId) ?? <StyleSample style={design} className="flex-1" />}</span>
      <span className="flex w-[22%] shrink-0 flex-col gap-0.5">
        {image(faceAssetId)}
        {image(logoAssetId, 'contain', '[&_img]:p-1.5')}
        <Palette style={design} className="min-h-0 flex-1" />
      </span>
    </span>
  );
}

/** The same, small: one picture beside a name. */
export function StylePicture({ style, className }: { style: StudioProfile; className?: string }) {
  const { styleAssetId, style: design } = style.settings;
  const { queries } = useStudioAssets(styleAssetId ? [styleAssetId] : []);
  const url = queries[0]?.data?.url;
  return url
    ? <Thumb src={url} alt="" className={cn('rounded-md', className)} />
    : <StyleSample style={design} className={cn('aspect-video rounded-md', className)} />;
}
