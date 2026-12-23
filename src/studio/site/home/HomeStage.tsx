import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useContentPrefetch } from '../../../hooks/useContentPrefetch';
import { videoQueryOptions } from '../../../queries/publicContent';
import { site } from '../../copy/site';
import { useMiniPlayer } from '../../player/miniPlayerStore';
import { selectPlaybackSource } from '../../player/playbackSource';
import { Avatar, ButtonLink, cn, IconButton, Skeleton, Thumb } from '../../ui';
import { prefersStill } from '../../ui/inputMode';
import { coverOf } from '../../video';
import { channelAddress, faceOf, videoAddress, type SiteVideo } from '../video';

const words = site.home;
/** The picture is looked at first; then it comes to life. */
const ALIVE_AFTER_MS = 1800;
const ALIVE_FOR_S = 30;

export interface HomeStageProps {
  videos: readonly SiteVideo[];
  /** The window is taller than a video: the words go under the picture. */
  tall: boolean;
  /** The sheet hides it: nothing plays unseen. */
  covered: boolean;
}

/** The page opens on one video as large as the window; the other featured ones wait beside it. */
export function HomeStage({ videos, tall, covered }: HomeStageProps) {
  const prefetch = useContentPrefetch();
  const [at, setAt] = useState(0);
  const video = videos[at] ?? videos[0];
  // A video that goes on in the corner is the one being watched: the picture does not move beside it.
  const playing = useMiniPlayer() !== null;
  const { channel } = video;
  return (
    <div {...prefetch} className={cn('absolute inset-0', tall && 'flex flex-col md:pt-[4.75rem]')}>
      <div className={cn(tall ? 'relative aspect-video w-full shrink-0' : 'absolute inset-0')}>
        <Picture key={video.id} video={video} still={covered || playing} />
      </div>
      {!tall && <span aria-hidden="true" className="st-shade absolute inset-x-0 bottom-0 h-3/4" />}
      <div className={cn('flex gap-x-10 gap-y-6 px-4 sm:px-6 lg:px-10', tall ? 'flex-col pt-5' : 'absolute inset-x-0 bottom-10 items-end justify-between')}>
        <div className="min-w-0 max-w-4xl">
          <h2 className="line-clamp-3 text-stage font-semibold text-st-fg">{video.title || site.untitled}</h2>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-4">
            <ButtonLink to={videoAddress(video)} variant="solid" size="lg"><Play aria-hidden="true" className="fill-current" />{words.watch}</ButtonLink>
            {channel && (
              <Link to={channelAddress(channel)} className="flex min-w-0 items-center gap-2.5 rounded-lg text-ui font-medium text-st-fg underline-offset-2 hover:underline">
                <Avatar src={faceOf(channel)} name={channel.name} className="size-9 text-ui" /><span className="truncate">{channel.name}</span>
              </Link>
            )}
          </div>
        </div>
        {videos.length > 1 && (
          <div role="group" aria-label={words.featured} className="flex shrink-0 gap-2.5">
            {videos.map((other, index) => (
              <button
                key={other.id}
                type="button"
                aria-pressed={index === at}
                aria-label={words.show(other.title || site.untitled)}
                onClick={() => setAt(index)}
                className={cn('w-28 rounded-lg transition-opacity duration-150 xl:w-36', index === at ? 'outline outline-2 outline-offset-2 outline-st-fg' : 'opacity-60 hover:opacity-100')}
              >
                <Thumb src={coverOf(other)} alt="" fallback={other.channel && <Avatar src={faceOf(other.channel)} name={other.channel.name} />} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Its image at once, then its first seconds without sound, once: it is a picture that moves, not a
 * viewing, so nothing is counted. The image comes back at the end.
 */
function Picture({ video, still }: { video: SiteVideo; still: boolean }) {
  const [alive, setAlive] = useState(false);
  const [moving, setMoving] = useState(false);
  const [held, setHeld] = useState(false);
  const element = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (prefersStill() || connection?.saveData) return;
    const timer = window.setTimeout(() => setAlive(true), ALIVE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);
  // The lists do not say where a video's file is.
  const { data } = useQuery({ ...videoQueryOptions(String(video.id)), enabled: alive && !still });
  const source = alive && data ? selectPlaybackSource(data) : '';
  useEffect(() => {
    const node = element.current;
    if (!node) return;
    if (still || held) node.pause(); else node.play()?.catch(() => undefined);
  }, [still, held, source]);
  // It stops under the image that fades back over it.
  const end = () => { setMoving(false); setHeld(true); };
  const { channel } = video;
  const Icon = held ? Play : Pause;
  return (
    <>
      <Thumb src={coverOf(video)} alt="" eager className="absolute inset-0 aspect-auto size-full rounded-none" fallback={channel && <Avatar src={faceOf(channel)} name={channel.name} className="size-20 text-display" />} />
      {source && (
        <video
          ref={element}
          src={source}
          muted
          playsInline
          tabIndex={-1}
          aria-hidden="true"
          onPlaying={() => setMoving(true)}
          onTimeUpdate={({ currentTarget }) => { if (currentTarget.currentTime >= ALIVE_FOR_S) end(); }}
          onEnded={end}
          onError={end}
          className={cn('absolute inset-0 size-full object-cover transition-opacity duration-700', !moving && 'opacity-0')}
        />
      )}
      {moving && <IconButton label={held ? words.resume : words.pause} onClick={() => setHeld(!held)} className="absolute right-4 top-4 rounded-full bg-st-overlay text-st-fg sm:right-6 lg:right-10"><Icon aria-hidden="true" /></IconButton>}
    </>
  );
}

export const HomeStageSkeleton = () => (
  <div aria-hidden="true" className="absolute inset-0">
    <Skeleton className="absolute inset-0 rounded-none" />
    <div className="absolute bottom-10 left-4 space-y-5 sm:left-6 lg:left-10"><Skeleton className="h-14 w-[min(36rem,80vw)]" /><Skeleton className="h-11 w-28 rounded-xl" /></div>
  </div>
);
