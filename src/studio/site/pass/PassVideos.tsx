import React from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import type { Pass, PassVideo } from '../../../types/pass';
import { pass as copy } from '../../copy/pass';
import { site } from '../../copy/site';
import { cn, DurationChip, Thumb } from '../../ui';
import { Grid } from '../Grid';
import { cardGround, cardLink } from '../VideoCard';

export const videoTitle = (video: Pick<PassVideo, 'title'>): string => video.title || site.untitled;

export interface PassVideosProps {
  pass: Pass;
  /** The person can watch them. */
  open: boolean;
  /** The one on the stage. */
  playing?: string;
  onChoose?: () => void;
}

/** The videos of a pass, in the order its creator gave them. */
export function PassVideos({ pass, open, playing, onChoose }: PassVideosProps) {
  return (
    <Grid>
      {pass.videos.map((video) => {
        const current = video.id === playing;
        // Without a word from the server about one video, the pass decides.
        const shut = open && video.has_access === false;
        const title = videoTitle(video);
        return (
          <article key={video.id} className={cn('min-w-0', open && !shut && cardGround)}>
            <Thumb src={video.thumbnail_url} alt="" className={cn(current && 'outline outline-2 outline-offset-2 outline-st-fg', shut && 'opacity-60')}><DurationChip seconds={video.duration ?? 0} /></Thumb>
            <h3 className="mt-3 line-clamp-2 text-ui font-medium text-st-fg">
              {open && !shut ? <Link to={`/watch/${pass.id}?video=${video.id}`} aria-current={current || undefined} onClick={onChoose} className={cn('rounded-sm outline-offset-4', cardLink)}>{title}</Link> : title}
            </h3>
            {current && <p className="mt-0.5 text-ui-sm text-st-fg-2">{copy.watch.playing}</p>}
            {shut && <p className="mt-0.5 flex items-center gap-1.5 text-ui-sm text-st-fg-2"><Lock aria-hidden="true" className="size-3.5" />{copy.watch.locked}</p>}
          </article>
        );
      })}
    </Grid>
  );
}
