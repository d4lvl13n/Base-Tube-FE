import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { ThumbnailItem } from '../../../types/thumbnail';
import { hubGallery as words } from '../../copy/hubGallery';
import { imageShape } from '../../library/images';
import { Wall, WallThumb } from '../../library/Wall';
import { cn } from '../../ui';
import { thumbnailName } from './OpenThumbnail';
import { FROM_WALL } from './useOpenThumbnail';

export interface GalleryWallProps {
  thumbnails: readonly ThumbnailItem[];
  addressOf: (id: string) => string;
  onImageError: (id: string) => void;
  /** Another search is on its way: what is shown is about to change. */
  stale: boolean;
  /** Reads more before the end is reached. Missing when there is no more, or when it just failed. */
  onNearEnd?: () => void;
}

/** The thumbnails. All of one opens it. */
export function GalleryWall({ thumbnails, addressOf, onImageError, stale, onNearEnd }: GalleryWallProps) {
  return (
    <div aria-busy={stale || undefined} className={cn('relative transition-opacity duration-150', stale && 'opacity-60')}>
      <Wall kind="images" label={words.list}>
        {thumbnails.map((image) => (
          <li key={image.id}>
            <Link to={addressOf(image.id)} state={FROM_WALL} preventScrollReset className="group block rounded-lg">
              <WallThumb src={image.thumbnailUrl} alt={thumbnailName(image)} shape={imageShape(image.size)} onError={() => onImageError(image.id)}>
                <span aria-hidden="true" className="absolute inset-0 rounded-[inherit] outline outline-2 -outline-offset-2 outline-transparent transition-[outline-color] duration-150 group-hover:outline-white" />
              </WallThumb>
            </Link>
          </li>
        ))}
      </Wall>
      {onNearEnd && <NearEnd key={thumbnails.length} onReach={onNearEnd} />}
    </div>
  );
}

/** The last stretch of the wall, one screen tall: seeing its top means the end is near. */
function NearEnd({ onReach }: { onReach: () => void }) {
  const mark = useRef<HTMLSpanElement>(null);
  const reach = useRef(onReach);
  reach.current = onReach;
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) reach.current(); });
    observer.observe(mark.current!);
    return () => observer.disconnect();
  }, []);
  return <span ref={mark} aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 h-screen max-h-full w-px" />;
}
