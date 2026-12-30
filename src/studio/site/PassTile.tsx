import React from 'react';
import { Link } from 'react-router-dom';
import type { Pass } from '../../types/pass';
import { site } from '../copy/site';
import { passImage, publicPassPath } from '../pass';
import { cn, Skeleton, Thumb } from '../ui';
import { cardGround, cardLink } from './VideoCard';

/** One pass: its first video, its name, and its price while the person does not have it. */
export function PassTile({ pass, poster = false, owned = false, heading: Heading = 'h3' }: { pass: Pass; /** Upright, like a ticket. */ poster?: boolean; /** It opens on its videos. */ owned?: boolean; heading?: 'h2' | 'h3' }) {
  return (
    <article className={cn('min-w-0', cardGround)}>
      <Thumb src={passImage(pass)} alt="" className={cn(poster && 'aspect-[4/5] rounded-xl')} />
      <div className="mt-3 flex items-start justify-between gap-4">
        <Heading className="line-clamp-2 min-w-0 text-ui font-medium text-st-fg"><Link to={owned ? `/watch/${pass.id}` : publicPassPath(pass)} className={cn('rounded-sm outline-offset-4', cardLink)}>{pass.title || site.pass.untitled}</Link></Heading>
        {!owned && <p className="shrink-0 text-ui font-medium tabular-nums text-st-fg">{pass.formatted_price}</p>}
      </div>
    </article>
  );
}

export const PassTileSkeleton = () => (
  <div aria-hidden="true"><Skeleton className="aspect-video rounded-lg" /><div className="mt-3 flex justify-between gap-4"><Skeleton className="h-4 w-3/5" /><Skeleton className="h-4 w-12" /></div></div>
);
