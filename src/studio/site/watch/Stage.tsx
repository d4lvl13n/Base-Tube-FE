import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronUp, X } from 'lucide-react';
import { useChannelOverview } from '../../../hooks/useChannelOverview';
import { useComments } from '../../../hooks/useComments';
import type { Channel } from '../../../types/channel';
import type { Video } from '../../../types/video';
import { descriptionToPreview } from '../../../utils/descriptionText';
import { site } from '../../copy/site';
import { watch } from '../../copy/watch';
import type { VideoPlayerRef } from '../../player/VideoPlayer';
import { shortDay } from '../../time';
import { Avatar, Button, cn, IconButton, Skeleton } from '../../ui';
import { prefersStill } from '../../ui/inputMode';
import { useUrlState } from '../../useUrlState';
import { useViewport } from '../../useViewport';
import { Dock } from '../Dock';
import { RisingSheet } from '../RisingSheet';
import { SubscribeButton } from '../SubscribeButton';
import { toTop } from '../scroll';
import { StageDim, useRise, useTallWindow } from '../useStage';
import { channelAddress, faceOf } from '../video';
import { CommentSection } from './comments/CommentSection';
import { Description } from './Description';
import { MoreVideos } from './MoreVideos';
import { StagePanel, type StagePanelName } from './StagePanel';
import { StagePlayer } from './StagePlayer';
import { Wheel } from './Wheel';

/** While the wheel is open the controls must not go away by themselves. */
const AWAKE_EVERY_MS = 2000;

/** What floats over the video leaves together with the player's own controls. */
const floating = 'transition-opacity duration-200';
const away = 'pointer-events-none opacity-0';

export function Stage({ video }: { video: Video }) {
  const id = String(video.id);
  const phone = useViewport() === 'phone';
  const tall = useTallWindow();
  const [panel, setPanel] = useUrlState<StagePanelName | ''>('panel', '', ['comments', 'details']);
  const [wheel, setWheel] = useState(false);
  const player = useRef<VideoPlayerRef | null>(null);
  const [playing, setPlaying] = useState(false);
  const [asleep, setAsleep] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const rise = useRef<HTMLElement>(null);
  const covered = useRise(stage, rise);
  /** Watched, it follows the person down to the other videos; paused or never started, it stays on its stage. */
  const [follows, setFollows] = useState(false);
  // One request gives the channel, whether the person follows it or owns it, and its other videos.
  const { channel, videos: siblings } = useChannelOverview(video.channel?.handle || String(video.channel_id));
  const { total: comments } = useComments(id);

  useEffect(() => { if (covered) setFollows(player.current?.paused() === false); }, [covered]);
  const docked = covered && follows;
  const quiet = playing && asleep && !wheel;

  const onReady = useCallback((ready: VideoPlayerRef) => {
    player.current = ready;
    ready.on('playing', () => { setPlaying(true); setFollows(true); });
    ready.on('pause', () => setPlaying(false));
    ready.on('ended', () => setPlaying(false));
    ready.on('useractive', () => setAsleep(false));
    ready.on('userinactive', () => setAsleep(true));
  }, []);
  const wake = () => player.current?.wake();
  useEffect(() => {
    if (!wheel) return;
    const timer = window.setInterval(() => player.current?.wake(), AWAKE_EVERY_MS);
    return () => window.clearInterval(timer);
  }, [wheel]);
  // A person moving through the page with the keyboard must see where they are.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Tab') player.current?.wake(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toStage = () => toTop(prefersStill() ? 'auto' : 'smooth');
  const toMore = () => { rise.current?.scrollIntoView({ behavior: prefersStill() ? 'auto' : 'smooth', block: 'start' }); rise.current?.focus({ preventScroll: true }); };
  const beside = Boolean(panel) && !tall;

  const words = (
    <div className="min-w-0">
      <h1 className={cn('line-clamp-2 font-semibold text-st-fg', tall ? 'text-heading' : 'text-heading xl:text-display')}>{video.title || site.untitled}</h1>
      <Creator video={video} channel={channel} />
    </div>
  );

  return (
    <div className="st-stage" onPointerMove={wake}>
      {/* Out of the stage: it stays on top when the other videos cover it. */}
      {!phone && (
        <div className={cn('pointer-events-none sticky top-4 z-30 flex h-0 justify-center', beside && 'pr-[25.5rem]')}>
          <Dock className={cn('h-fit', floating, quiet && !covered && !tall ? away : 'pointer-events-auto')} />
        </div>
      )}
      <div
        ref={stage}
        className={cn(
          'sticky top-[var(--st-page-sticky)]',
          // Under the picture there is room for the next videos to show their top.
          tall && !panel ? 'h-[calc(var(--st-page-height)-5rem)]' : 'h-[var(--st-page-height)]',
          docked ? 'pointer-events-none z-20' : 'bg-st-well',
          tall && 'flex flex-col',
          tall && !phone && 'pt-[4.75rem] [--stage-top:4.75rem]',
        )}
      >
        {/* Keeps the place of the picture while it is in the corner. */}
        <div className={cn(tall ? 'relative aspect-video w-full shrink-0' : cn('absolute inset-y-0 left-0', beside ? 'right-[25.5rem]' : 'right-0'))}>
          <div className={cn(docked ? 'st-docked st-rise pointer-events-auto fixed bottom-[calc(1rem+var(--st-bottom-bar,0px))] right-4 aspect-video w-44 overflow-hidden rounded-xl shadow-st-float sm:w-[22rem]' : 'absolute inset-0')}>
            <StagePlayer video={video} onReady={onReady} />
            {docked && (
              <>
                <button type="button" aria-label={watch.next.back} onClick={toStage} className="absolute inset-0 rounded-xl" />
                <IconButton size="sm" variant="secondary" label={watch.next.stop} tooltip={false} onClick={() => { player.current?.pause(); setFollows(false); }} className="absolute right-1.5 top-1.5 bg-st-overlay"><X aria-hidden="true" /></IconButton>
              </>
            )}
          </div>
        </div>

        {tall ? <div className={cn('min-h-0 px-4 pt-4 sm:px-6', docked && 'invisible')}>{words}<About video={video} onOpen={() => setPanel('details')} /></div> : (
          <>
            <div className={cn('absolute bottom-[5.5rem] left-6', floating, beside ? 'right-[33rem]' : 'right-40', (quiet || docked) && away)}>{words}</div>
            <Button variant="ghost" size="sm" onClick={toMore} className={cn('absolute bottom-3 z-10 -translate-x-1/2 text-st-fg', floating, beside ? 'left-[calc((100%-25.5rem)/2)]' : 'left-1/2', (quiet || docked) && away)}><ChevronUp aria-hidden="true" />{watch.next.label}</Button>
          </>
        )}

        {/* The names of the actions stay readable over any picture. */}
        <span aria-hidden="true" className={cn('pointer-events-none absolute inset-0 bg-black/50', floating, !wheel && 'opacity-0')} />
        <Wheel
          video={video}
          owner={channel?.isOwner}
          comments={comments}
          open={wheel}
          onOpenChange={setWheel}
          onPanel={setPanel}
          className={cn('absolute z-10', floating, tall ? 'bottom-8 right-4' : cn('bottom-[5.5rem]', beside ? 'right-[27rem]' : 'right-6'), (quiet || docked) && away, tall && panel && 'invisible')}
        />

        {panel && !docked && (
          <StagePanel key={panel} title={panel === 'comments' ? watch.comments.title(comments) : watch.description.label} onClose={() => setPanel('')} className={tall ? 'inset-x-0 bottom-0 top-[calc(56.25vw+var(--stage-top,0px))] rounded-t-2xl' : 'inset-y-3 right-3 w-[24.5rem] rounded-2xl'}>
            {panel === 'comments' ? <CommentSection videoId={id} owner={channel?.isOwner ?? false} /> : <Details video={video} />}
          </StagePanel>
        )}
        {!docked && <StageDim />}
      </div>

      <RisingSheet ref={rise} label={watch.next.label}><MoreVideos videoId={video.id} channel={channel} siblings={siblings} /></RisingSheet>
    </div>
  );
}

/** Who made it, and the way to follow them. */
function Creator({ video, channel }: { video: Video; channel?: Channel }) {
  const known = channel ?? video.channel;
  if (!known) return null;
  return (
    <div className="mt-3 flex min-w-0 items-center gap-4">
      <Link to={channelAddress(known)} className="flex min-w-0 items-center gap-2.5 rounded-lg text-ui font-medium text-st-fg underline-offset-2 hover:underline">
        <Avatar src={faceOf(known)} name={known.name} className="size-9 text-ui" />
        <span className="truncate">{known.name}</span>
      </Link>
      {channel ? <SubscribeButton channel={channel} /> : <Skeleton className="h-9 w-[7.75rem] rounded-lg coarse:h-11" />}
    </div>
  );
}

/** How many watched it, and since when. */
const Facts = ({ video }: { video: Video }) => (
  <span className="flex flex-wrap gap-x-4 text-ui font-medium tabular-nums text-st-fg"><span>{watch.description.views(video.views_count ?? 0)}</span><span>{shortDay(video.createdAt)}</span></span>
);

/** Under the picture of a tall window: the first lines, which open the rest. */
function About({ video, onOpen }: { video: Video; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="mt-5 block w-full rounded-lg text-left">
      <Facts video={video} />
      <span className="mt-1.5 line-clamp-4 text-ui text-st-fg-2">{descriptionToPreview(video.description)}</span>
    </button>
  );
}

function Details({ video }: { video: Video }) {
  return (
    <>
      <Facts video={video} />
      <Description content={video.description} open className="mt-3" />
    </>
  );
}
