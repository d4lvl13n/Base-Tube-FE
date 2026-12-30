import React from 'react';
import { Link } from 'react-router-dom';
import { Check, Lock } from 'lucide-react';
import type { Pass, PassVideo } from '../../../types/pass';
import type { SpaceVideo } from '../../../types/passSpace';
import { pass as copy } from '../../copy/pass';
import { site } from '../../copy/site';
import { Badge, cn, DurationChip, ProgressBar, Thumb } from '../../ui';
import { Grid } from '../Grid';
import { cardGround, cardLink } from '../VideoCard';
import { Description } from '../watch/Description';

const words = copy.watch;
export const videoTitle = (video: Pick<PassVideo, 'title'>): string => video.title || site.untitled;

export interface PassVideosProps {
  pass: Pass;
  /** The person can watch them. */
  open: boolean;
  /** The one on the stage. */
  playing?: string;
  /** How far the person is in each of them. */
  progress?: readonly SpaceVideo[];
  /** One under the other with what the creator wrote about each, once there is something written. */
  described?: boolean;
  onChoose?: () => void;
}

/** The videos of a pass, in the order its creator gave them. */
export function PassVideos({ pass, open, playing, progress, described = false, onChoose }: PassVideosProps) {
  const rows = described && pass.videos.some(({ description }) => description?.trim());
  const cards = pass.videos.map((video) => {
    const current = video.id === playing;
    // Without a word from the server about one video, the pass decides.
    const shut = open && video.has_access === false;
    const title = videoTitle(video);
    const known = progress?.find(({ id }) => id === video.id);
    const finished = known?.progress?.finished === true;
    const length = video.duration || known?.duration || 0;
    const percent = !finished && length ? Math.min(100, Math.round(((known?.progress?.positionSeconds ?? 0) / length) * 100)) : 0;
    const states = [
      current && <span key="playing">{words.playing}</span>,
      finished && <span key="finished" className="flex items-center gap-1"><Check aria-hidden="true" className="size-3.5" />{words.finished}</span>,
      shut && <span key="shut" className="flex items-center gap-1.5"><Lock aria-hidden="true" className="size-3.5" />{words.locked}</span>,
      known?.isNew && !current && <Badge key="new">{words.fresh}</Badge>,
    ].filter(Boolean);
    return (
      <article key={video.id} className={cn('min-w-0', rows && 'grid content-start gap-x-6 sm:grid-cols-[15.5rem_minmax(0,1fr)]', open && !shut && cardGround)}>
        <Thumb src={video.thumbnail_url} alt="" className={cn(current && 'outline outline-2 outline-offset-2 outline-st-fg', shut && 'opacity-60')}>
          <DurationChip seconds={video.duration ?? 0} />
          {percent > 0 && <ProgressBar value={percent} label={words.watched(percent)} className="absolute inset-x-0 bottom-0 rounded-none bg-black/60" />}
        </Thumb>
        <div className={cn('min-w-0', rows ? 'mt-3 sm:mt-0' : 'mt-3')}>
          <h3 className="line-clamp-2 text-ui font-medium text-st-fg">
            {open && !shut ? <Link to={`/watch/${pass.id}?video=${video.id}`} aria-current={current || undefined} onClick={onChoose} className={cn('rounded-sm outline-offset-4', cardLink)}>{title}</Link> : title}
          </h3>
          {states.length > 0 && <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-ui-sm text-st-fg-2">{states}</p>}
          {/* Over the link of the card: its own links and "Show more" can be pressed. */}
          {rows && <Description content={video.description} className="relative z-10 mt-1.5" />}
        </div>
      </article>
    );
  });
  return rows ? <div className="space-y-8">{cards}</div> : <Grid>{cards}</Grid>;
}
