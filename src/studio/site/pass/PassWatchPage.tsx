import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { ChevronUp, MessageCircle, X } from 'lucide-react';
import { lostThePass } from '../../../api/passSpace';
import { usePassDetails } from '../../../hooks/usePass';
import { usePassSpace, useSetPassEmails, useWatchProgress } from '../../../hooks/usePassSpace';
import { useChannelOverview } from '../../../hooks/useChannelOverview';
import { getPlaybackErrorMessage, PlaybackError, usePlayToken, type StorageTier } from '../../../hooks/usePlayToken';
import type { Pass, PassVideo } from '../../../types/pass';
import type { PassSpace, SpaceVideo } from '../../../types/passSpace';
import { pass as copy } from '../../copy/pass';
import { site } from '../../copy/site';
import { watch } from '../../copy/watch';
import { publicPassPath } from '../../pass';
import type { VideoPlayerRef } from '../../player/VideoPlayer';
import { useSession } from '../../shell/useSession';
import { Button, ButtonLink, cn, EmptyState, IconButton, LoadError, Skeleton, Spinner, Switch, toast } from '../../ui';
import { prefersStill } from '../../ui/inputMode';
import { usePageTitle } from '../../usePageTitle';
import { useUrlState } from '../../useUrlState';
import { useViewport } from '../../useViewport';
import { Dock } from '../Dock';
import { signInFrom } from '../join/returnTo';
import { RisingSheet } from '../RisingSheet';
import { toTop } from '../scroll';
import { SubscribeButton } from '../SubscribeButton';
import { StageDim, useRise, useTallWindow } from '../useStage';
import { Description } from '../watch/Description';
import { StagePanel } from '../watch/StagePanel';
import { AfterPass } from './AfterPass';
import { CreatorNote } from './CreatorNote';
import { Discussion } from './discussion/Discussion';
import { PassFiles } from './PassFiles';
import { PassPlayer } from './PassPlayer';
import { channelOf, PANEL_PLACE, PassCreator, passTitle } from './PassStage';
import { PassVideos, videoTitle } from './PassVideos';

const words = copy.watch;
const floating = 'transition-opacity duration-200';
const away = 'pointer-events-none opacity-0';
const heading2 = 'mb-4 text-heading font-semibold text-st-fg';
/** The page waits this long to know where the person was. Then it opens without it. */
const PLACE_WITHIN_MS = 4000;
/** A little before the last position: enough to find the thread again. */
const BACK_SECONDS = 5;

/** The videos of a pass, for who has it: the same stage as any video. Anyone else is sent to its sale page. */
export default function PassWatchPage() {
  const { passId = '' } = useParams<{ passId: string }>();
  return <PassWatch key={passId} passId={passId} />;
}

function PassWatch({ passId }: { passId: string }) {
  const location = useLocation();
  const session = useSession();
  const { data: pass, error, isPending, isFetching, refetch } = usePassDetails(passId);
  const [chosen, choose] = useUrlState<string>('video', '');
  const [message] = useUrlState<string>('message', '');
  const [from] = useUrlState<string>('from', '');
  const open = pass?.has_access === true;

  const { data: space, error: spaceError, isFetchedAfterMount, isFetching: spaceLoading, refetch: readSpace } = usePassSpace(pass?.id ?? '', open);
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => setLate(true), PLACE_WITHIN_MS);
    return () => window.clearTimeout(timer);
  }, [open]);
  /** Decided once: what the person finishes meanwhile must not change the video in front of them. */
  const opening = useRef<string | null>();
  const ready = open && (isFetchedAfterMount || late);
  if (ready && opening.current === undefined) opening.current = space?.resumeVideoId ?? null;

  const find = (id?: string | null) => pass?.videos.find((one) => one.id === id);
  const video = find(chosen) ?? find(opening.current) ?? pass?.videos[0];
  usePageTitle(pass && (video?.title || passTitle(pass)), site.product);

  // The server no longer knows the person as a holder: the pass says it too, and the page leaves.
  const checkAccess = useCallback(() => { void refetch(); }, [refetch]);
  useEffect(() => { if (lostThePass(spaceError)) checkAccess(); }, [spaceError, checkAccess]);

  if (pass && ready && video) {
    return <PassWatchStage pass={pass} video={video} space={space} spaceFailed={Boolean(spaceError) && !space} spaceLoading={spaceLoading} onSpaceRetry={() => void readSpace()} onChoose={choose} onLost={checkAccess} />;
  }
  // From an email: its reader has the pass, signs in first, and comes back to where it leads.
  const signingIn = (Boolean(message) || from === 'email') && session !== 'member';
  // Just paid: what is known is from before, and the answer is on its way.
  if (pass && !open && !isFetching && !(signingIn && session === 'loading')) return <Navigate to={signingIn ? signInFrom(location) : publicPassPath(pass)} replace />;
  const missing = (error as { response?: { status?: number } } | null)?.response?.status === 404 || Boolean(pass?.has_access && !video);
  return (
    <Waiting>
      {missing ? <EmptyState heading="h1" title={copy.missing} action={<ButtonLink variant="solid" to="/profile/passes">{copy.paid.toPasses}</ButtonLink>} />
        : isPending || isFetching || pass ? <div aria-hidden="true" className="absolute bottom-24 left-6 space-y-4"><Skeleton className="h-8 w-[min(28rem,70vw)]" /><Skeleton className="h-9 w-52" /></div>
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

interface PassWatchStageProps {
  pass: Pass;
  video: PassVideo;
  /** Missing when it could not be read: the videos play all the same. */
  space?: PassSpace;
  spaceFailed: boolean;
  spaceLoading: boolean;
  onSpaceRetry: () => void;
  onChoose: (id: string, options?: { push?: boolean }) => void;
  onLost: () => void;
}

function PassWatchStage({ pass, video, space, spaceFailed, spaceLoading, onSpaceRetry, onChoose, onLost }: PassWatchStageProps) {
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
  const known = space?.videos.find(({ id }) => id === video.id);
  const { onTime, onSaved, onLeft } = useWatchProgress(pass.id);

  const [panel, setPanel] = useUrlState<'discussion' | ''>('panel', '', ['discussion']);
  const [asked, setAsked] = useUrlState<string>('message', '');
  const message = /^[1-9]\d{0,9}$/.test(asked) ? Number(asked) : null;
  const talking = panel === 'discussion' || message !== null;
  const beside = talking && !tall;
  const quietTalk = () => { setPanel(''); setAsked(''); };
  // Whether the person follows the creator, and what else the creator published.
  const maker = channelOf(pass);
  const { channel, videos: siblings } = useChannelOverview(maker?.handle || (maker?.id ? String(maker.id) : undefined));
  const at = pass.videos.findIndex(({ id }) => id === video.id);
  const following = pass.videos.slice(at + 1).find(({ has_access: open }) => open !== false);
  const next = following && { title: videoTitle(following), play: () => { onChoose(following.id, { push: true }); toStage(); } };

  const toStage = () => toTop(prefersStill() ? 'auto' : 'smooth');
  const toMore = () => { rise.current?.scrollIntoView({ behavior: prefersStill() ? 'auto' : 'smooth', block: 'start' }); rise.current?.focus({ preventScroll: true }); };

  const title = <h1 className={cn('line-clamp-2 font-semibold text-st-fg', tall ? 'text-heading' : 'text-heading xl:text-display')}>{video.title || passTitle(pass)}</h1>;
  const creator = <PassCreator pass={pass}>{channel && <SubscribeButton channel={channel} />}</PassCreator>;
  const messages = space?.discussion.total ?? 0;
  const discuss = space && (
    <Button aria-expanded={talking} onClick={() => setPanel('discussion')} className="bg-st-overlay">
      <MessageCircle aria-hidden="true" />{copy.discussion.title}{messages > 0 && <span className="tabular-nums text-st-fg-2">{messages.toLocaleString('en-US')}</span>}
    </Button>
  );

  return (
    <div className="st-stage" onPointerMove={() => player.current?.wake()}>
      {/* Out of the stage: it stays on top when the other videos cover it. */}
      {!phone && <div className={cn('pointer-events-none sticky top-4 z-30 flex h-0 justify-center', beside && 'pr-[25.5rem]')}><Dock className={cn('h-fit', floating, quiet ? away : 'pointer-events-auto')} /></div>}
      <div
        ref={stage}
        className={cn(
          'sticky top-[var(--st-page-sticky)]',
          // Under the picture there is room for what follows to show its top.
          tall && !talking ? 'h-[min(calc(var(--st-page-height)-5rem),calc(56.25vw+14rem))]' : 'h-[var(--st-page-height)]',
          docked ? 'pointer-events-none z-20' : 'bg-st-well',
          tall && 'flex flex-col',
          tall && !phone && 'pt-[4.75rem] [--stage-top:4.75rem]',
        )}
      >
        {/* Keeps the place of the picture while it is in the corner. */}
        <div className={cn(tall ? 'relative aspect-video w-full shrink-0' : cn('absolute inset-y-0 left-0', beside ? 'right-[25.5rem]' : 'right-0'))}>
          <div className={cn(docked ? 'st-rise pointer-events-auto fixed bottom-[calc(1rem+var(--st-bottom-bar,0px))] right-4 aspect-video w-44 overflow-hidden rounded-xl shadow-st-float sm:w-[22rem]' : 'absolute inset-0')}>
            {problem ? <div className="absolute inset-0 grid place-items-center p-4"><LoadError className="w-full max-w-md bg-st-overlay" onRetry={retry}>{problem}</LoadError></div>
              : address ? <PassPlayer key={video.id} ref={player} address={address} poster={video.thumbnail_url} passVideoId={video.id} start={space ? placeOf(known) : undefined} news={{ onTime: (position, watched) => onTime(video.id, position, watched), onSaved: (completed) => onSaved(video.id, completed), onLeft }} next={next} small={docked} onPlaying={setPlaying} onQuiet={setAsleep} onFailed={fail} />
                : <div role="status" aria-label={site.home.watch} className="absolute inset-0 grid place-items-center text-st-fg"><Spinner className="size-9" /></div>}
            {docked && (
              <>
                <button type="button" aria-label={watch.next.back} onClick={toStage} className="absolute inset-0 rounded-xl" />
                <IconButton size="sm" variant="secondary" label={watch.next.stop} tooltip={false} onClick={() => { player.current?.pause(); setFollows(false); }} className="absolute right-1.5 top-1.5 bg-st-overlay"><X aria-hidden="true" /></IconButton>
              </>
            )}
          </div>
        </div>

        {tall ? (
          <div className={cn('min-h-0 px-4 pt-4 sm:px-6', docked && 'invisible')}>
            {title}
            {/* On a phone the discussion takes the next line. */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-4">{creator}{discuss}</div>
          </div>
        ) : (
          <>
            <div className={cn('pointer-events-none absolute bottom-[5.5rem] left-6 space-y-3 [&_a]:pointer-events-auto [&_button]:pointer-events-auto', floating, beside ? 'right-[27rem]' : 'right-56', (quiet || docked) && 'invisible opacity-0')}>{title}{creator}</div>
            {/* Kept while the panel is open: the focus comes back to it. */}
            <div className={cn('absolute bottom-[5.5rem] right-6 z-10', floating, talking && 'invisible', (quiet || docked) && 'invisible opacity-0')}>{discuss}</div>
            <Button variant="ghost" size="sm" onClick={toMore} className={cn('absolute bottom-3 z-10 -translate-x-1/2 text-st-fg', floating, beside ? 'left-[calc((100%-25.5rem)/2)]' : 'left-1/2', (quiet || docked) && away)}><ChevronUp aria-hidden="true" />{copy.sale.contents}</Button>
          </>
        )}

        {talking && !docked && (
          <StagePanel title={copy.discussion.title} onClose={quietTalk} className={tall ? PANEL_PLACE.tall : PANEL_PLACE.wide}>
            <Discussion passId={pass.id} videoId={video.id} several={several} onVideo={(id) => onChoose(id, { push: true })} message={message} onAll={() => { setPanel('discussion'); setAsked(''); }} onLost={onLost} />
          </StagePanel>
        )}
        {!docked && <StageDim />}
      </div>

      <RisingSheet ref={rise} label={copy.sale.contents} className="space-y-12">
        {spaceFailed && <LoadError retrying={spaceLoading} onRetry={onSpaceRetry}>{words.spaceFailed}</LoadError>}
        {space?.note && <CreatorNote pass={pass} note={space.note} own={space.role === 'creator'} />}
        <ThisVideo pass={pass} video={video} space={space} />
        <section>
          <header className="mb-4 flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <h2 className="min-w-0 break-words text-heading font-semibold text-st-fg"><Link to={publicPassPath(pass)} className="rounded-sm underline-offset-4 hover:underline">{passTitle(pass)}</Link></h2>
            {space && <Place space={space} />}
          </header>
          {several && <PassVideos pass={pass} open playing={video.id} progress={space?.videos} onChoose={toStage} />}
          <Description content={pass.description} className={several ? 'mt-8' : undefined} />
          {space?.role === 'buyer' && <Emails passId={pass.id} on={space.emails.on} />}
        </section>
        <AfterPass pass={pass} channel={channel} siblings={siblings} />
      </RisingSheet>
    </div>
  );
}

/** Where a video starts again. A finished one, or one barely started, is at 0. */
const placeOf = (known?: SpaceVideo): number => (known?.progress && !known.progress.finished ? Math.max(0, known.progress.positionSeconds - BACK_SECONDS) : 0);

/** What the creator wrote about the video on the stage, and the files to take away: its own first. */
function ThisVideo({ pass, video, space }: { pass: Pass; video: PassVideo; space?: PassSpace }) {
  const about = (video.description ?? space?.videos.find(({ id }) => id === video.id)?.description)?.trim();
  const files = space?.files ?? [];
  const titleOf = (id: string) => { const other = pass.videos.find((one) => one.id === id); return other && videoTitle(other); };
  if (!about && !files.length) return null;
  return (
    <div className={cn('grid gap-x-16 gap-y-10', about && files.length > 0 && 'lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]')}>
      {about && <section className="min-w-0"><h2 className={heading2}>{watch.description.label}</h2><Description key={video.id} content={about} /></section>}
      {space && files.length > 0 && (
        <section className="min-w-0">
          <h2 className="mb-2 text-heading font-semibold text-st-fg">{copy.files.title}</h2>
          <PassFiles key={video.id} passId={pass.id} files={files} videoId={video.id} titleOf={titleOf} own={space.role === 'creator'} />
        </section>
      )}
    </div>
  );
}

/** The person's own place in the pass: their number, and how far they are. Nobody else sees how far. */
function Place({ space: { member, progress: { finished, total } } }: { space: PassSpace }) {
  if (!member && !finished) return null;
  return (
    <p className="flex flex-wrap gap-x-4 text-ui tabular-nums text-st-fg-2">
      {member && <span className="font-medium text-st-fg">{words.member(member.number)}</span>}
      {finished > 0 && <span>{words.progress(finished, total)}</span>}
    </p>
  );
}

function Emails({ passId, on }: { passId: string; on: boolean }) {
  const change = useSetPassEmails(passId);
  return <Switch label={words.emails.label} info={words.emails.info} checked={on} disabled={change.isPending} onChange={(next) => change.mutate(next, { onError: () => { toast.error(words.emails.failed); } })} className="mt-8 w-fit" />;
}
