import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ChevronUp, X } from 'lucide-react';
import { usePassDetails } from '../../../hooks/usePass';
import { useChannelOverview } from '../../../hooks/useChannelOverview';
import { getPlaybackErrorMessage, PlaybackError, usePlayToken, type StorageTier } from '../../../hooks/usePlayToken';
import type { Pass, PassVideo } from '../../../types/pass';
import { pass as copy } from '../../copy/pass';
import { site } from '../../copy/site';
import { watch } from '../../copy/watch';
import { publicPassPath } from '../../pass';
import type { VideoPlayerRef } from '../../player/VideoPlayer';
import { Button, ButtonLink, cn, EmptyState, IconButton, LoadError, Skeleton, Spinner } from '../../ui';
import { prefersStill } from '../../ui/inputMode';
import { usePageTitle } from '../../usePageTitle';
import { useUrlState } from '../../useUrlState';
import { useViewport } from '../../useViewport';
import { Dock } from '../Dock';
import { RisingSheet } from '../RisingSheet';
import { toTop } from '../scroll';
import { SubscribeButton } from '../SubscribeButton';
import { StageDim, useRise, useTallWindow } from '../useStage';
import { Description } from '../watch/Description';
import { AfterPass } from './AfterPass';
import { PassPlayer } from './PassPlayer';
import { channelOf, PassCreator, passTitle } from './PassStage';
import { PassVideos, videoTitle } from './PassVideos';

const words = copy.watch;
const floating = 'transition-opacity duration-200';
const away = 'pointer-events-none opacity-0';

/** The videos of a pass, for who has it: the same stage as any video. Anyone else is sent to its sale page. */
export default function PassWatchPage() {
  const { passId = '' } = useParams<{ passId: string }>();
  const { data: pass, error, isPending, isFetching, refetch } = usePassDetails(passId);
  const [chosen, choose] = useUrlState<string>('video', '');
  const video = pass?.videos.find(({ id }) => id === chosen) ?? pass?.videos[0];
  usePageTitle(pass && (video?.title || passTitle(pass)), site.product);

  if (pass?.has_access === true && video) return <PassWatchStage pass={pass} video={video} onChoose={choose} />;
  // Just paid: what is known is from before, and the answer is on its way.
  if (pass && pass.has_access !== true && !isFetching) return <Navigate to={publicPassPath(pass)} replace />;
  const missing = (error as { response?: { status?: number } } | null)?.response?.status === 404 || Boolean(pass?.has_access && !video);
  return (
    <Waiting>
      {missing ? <EmptyState heading="h1" title={copy.missing} action={<ButtonLink variant="solid" to="/profile/passes">{copy.paid.toPasses}</ButtonLink>} />
        : isPending || isFetching ? <div aria-hidden="true" className="absolute bottom-24 left-6 space-y-4"><Skeleton className="h-8 w-[min(28rem,70vw)]" /><Skeleton className="h-9 w-52" /></div>
          : <LoadError className="mx-4 w-full max-w-md" onRetry={() => void refetch()}>{copy.failed}</LoadError>}
    </Waiting>
  );
}

function Waiting({ children }: { children: React.ReactNode }) {
  const phone = useViewport() === 'phone';
  return (
    <div className="relative grid h-[var(--st-page-height)] place-items-center bg-st-well">
      {!phone && <Dock className="absolute left-1/2 top-4 -translate-x-1/2" />}
      {children}
    </div>
  );
}

/** Where the video is, asked for each video: the address is the person's own, and lasts a short time. */
function usePlayback(video: PassVideo) {
  const { getToken, clearCache } = usePlayToken();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ of: string; address?: string; problem?: string }>();
  const { id } = video;
  const tier = (video.storage_tier as StorageTier) || 'external';
  useEffect(() => {
    let left = false;
    getToken(id, tier).then(
      ({ embed_url: embed, playback_url: file }) => { if (!left) setState({ of: id, address: embed || file }); },
      (error) => { if (!left) setState({ of: id, problem: error instanceof PlaybackError ? getPlaybackErrorMessage(error).message : words.failed }); },
    );
    return () => { left = true; };
  }, [id, tier, attempt, getToken]);
  const fail = useCallback(() => setState({ of: id, problem: words.failed }), [id]);
  const retry = () => { clearCache(id); setState(undefined); setAttempt((now) => now + 1); };
  const now = state?.of === id ? state : undefined;
  return { address: now?.address, problem: now?.problem, fail, retry };
}

function PassWatchStage({ pass, video, onChoose }: { pass: Pass; video: PassVideo; onChoose: (id: string, options?: { push?: boolean }) => void }) {
  const phone = useViewport() === 'phone';
  const tall = useTallWindow();
  const { address, problem, fail, retry } = usePlayback(video);
  const player = useRef<VideoPlayerRef>(null);
  const stage = useRef<HTMLDivElement>(null);
  const rise = useRef<HTMLElement>(null);
  const covered = useRise(stage, rise);
  const [playing, setPlaying] = useState(false);
  const [asleep, setAsleep] = useState(false);
  /** Watched, it follows the person down to the other videos; paused or never started, it stays on its stage. */
  const [follows, setFollows] = useState(false);
  useEffect(() => { if (covered) setFollows(player.current?.paused() === false); }, [covered]);
  useEffect(() => { if (playing) setFollows(true); }, [playing]);
  const docked = covered && follows && Boolean(address);
  const quiet = asleep && !covered && !tall;

  // A person moving through the page with the keyboard must see where they are.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Tab') player.current?.wake(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const several = pass.videos.length > 1;
  // Whether the person follows the creator, and what else the creator published.
  const maker = channelOf(pass);
  const { channel, videos: siblings } = useChannelOverview(maker?.handle || (maker?.id ? String(maker.id) : undefined));
  const at = pass.videos.findIndex(({ id }) => id === video.id);
  const following = pass.videos.slice(at + 1).find(({ has_access: open }) => open !== false);
  const next = following && { title: videoTitle(following), play: () => { onChoose(following.id, { push: true }); toStage(); } };

  const toStage = () => toTop(prefersStill() ? 'auto' : 'smooth');
  const toMore = () => { rise.current?.scrollIntoView({ behavior: prefersStill() ? 'auto' : 'smooth', block: 'start' }); rise.current?.focus({ preventScroll: true }); };

  const heading = (
    <div className="min-w-0">
      <h1 className={cn('line-clamp-2 font-semibold text-st-fg', tall ? 'text-heading' : 'text-heading xl:text-display')}>{video.title || passTitle(pass)}</h1>
      <PassCreator pass={pass} className="mt-3">{channel && <SubscribeButton channel={channel} />}</PassCreator>
    </div>
  );

  return (
    <div className="st-stage" onPointerMove={() => player.current?.wake()}>
      {/* Out of the stage: it stays on top when the other videos cover it. */}
      {!phone && <div className="pointer-events-none sticky top-4 z-30 flex h-0 justify-center"><Dock className={cn('h-fit', floating, quiet ? away : 'pointer-events-auto')} /></div>}
      <div
        ref={stage}
        className={cn(
          'sticky top-[var(--st-page-sticky)]',
          // Under the picture there is room for what follows to show its top.
          tall ? 'h-[min(calc(var(--st-page-height)-5rem),calc(56.25vw+14rem))]' : 'h-[var(--st-page-height)]',
          docked ? 'pointer-events-none z-20' : 'bg-st-well',
          tall && 'flex flex-col',
          tall && !phone && 'pt-[4.75rem]',
        )}
      >
        {/* Keeps the place of the picture while it is in the corner. */}
        <div className={cn(tall ? 'relative aspect-video w-full shrink-0' : 'absolute inset-0')}>
          <div className={cn(docked ? 'st-rise pointer-events-auto fixed bottom-[calc(1rem+var(--st-bottom-bar,0px))] right-4 aspect-video w-44 overflow-hidden rounded-xl shadow-st-float sm:w-[22rem]' : 'absolute inset-0')}>
            {problem ? <div className="absolute inset-0 grid place-items-center p-4"><LoadError className="w-full max-w-md bg-st-overlay" onRetry={retry}>{problem}</LoadError></div>
              : address ? <PassPlayer key={video.id} ref={player} address={address} poster={video.thumbnail_url} passVideoId={video.id} next={next} small={docked} onPlaying={setPlaying} onQuiet={setAsleep} onFailed={fail} />
                : <div role="status" aria-label={site.home.watch} className="absolute inset-0 grid place-items-center text-st-fg"><Spinner className="size-9" /></div>}
            {docked && (
              <>
                <button type="button" aria-label={watch.next.back} onClick={toStage} className="absolute inset-0 rounded-xl" />
                <IconButton size="sm" variant="secondary" label={watch.next.stop} tooltip={false} onClick={() => { player.current?.pause(); setFollows(false); }} className="absolute right-1.5 top-1.5 bg-st-overlay"><X aria-hidden="true" /></IconButton>
              </>
            )}
          </div>
        </div>

        {tall ? <div className={cn('min-h-0 px-4 pt-4 sm:px-6', docked && 'invisible')}>{heading}</div> : (
          <>
            <div className={cn('pointer-events-none absolute bottom-[5.5rem] left-6 right-40 [&_a]:pointer-events-auto', floating, (quiet || docked) && 'invisible opacity-0')}>{heading}</div>
            <Button variant="ghost" size="sm" onClick={toMore} className={cn('absolute bottom-3 left-1/2 z-10 -translate-x-1/2 text-st-fg', floating, (quiet || docked) && away)}><ChevronUp aria-hidden="true" />{watch.next.label}</Button>
          </>
        )}
        {!docked && <StageDim />}
      </div>

      <RisingSheet ref={rise} label={watch.next.label} className="space-y-12">
        <section>
          <h2 className="mb-4 break-words text-heading font-semibold text-st-fg"><Link to={publicPassPath(pass)} className="rounded-sm underline-offset-4 hover:underline">{passTitle(pass)}</Link></h2>
          <Description content={pass.description} className={several ? 'mb-8' : undefined} />
          {several && <PassVideos pass={pass} open playing={video.id} onChoose={toStage} />}
        </section>
        <AfterPass pass={pass} channel={channel} siblings={siblings} />
      </RisingSheet>
    </div>
  );
}
