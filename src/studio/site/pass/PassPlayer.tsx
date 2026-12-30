import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Maximize, Minimize, Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { pass as copy } from '../../copy/pass';
import type { VideoPlayerRef } from '../../player/VideoPlayer';
import { Button, cn, IconButton, Spinner } from '../../ui';
import { formatDuration } from '../../video';
import { usePlayerKeys } from '../watch/usePlayerKeys';
import { FileVideo, YouTubeVideo, type Engine, type EngineEvents } from './engines';
import { usePassWatchTracking, type WatchNews } from './usePassWatchTracking';
import { youTubeId } from './youtube';

const words = copy.watch;
const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
/** Nobody moves: the controls leave the picture alone. */
const ASLEEP_AFTER_MS = 3000;

type FullScreenElement = HTMLElement & { webkitRequestFullscreen?: () => void };
type FullScreenDocument = Document & { webkitFullscreenElement?: Element | null; webkitFullscreenEnabled?: boolean; webkitExitFullscreen?: () => void };
const fullScreenDocument = () => document as FullScreenDocument;
const isFull = () => Boolean(document.fullscreenElement || fullScreenDocument().webkitFullscreenElement);
const canBeFull = () => Boolean(document.fullscreenEnabled || fullScreenDocument().webkitFullscreenEnabled);

export interface PassPlayerProps {
  /** Where the server says the video is, for this person and for a short time. */
  address: string;
  poster?: string;
  passVideoId: string;
  /** Where the person was: it starts there, and offers to start over. Undefined until it is known. */
  start?: number;
  news?: WatchNews;
  next?: { title: string; play: () => void };
  /** In the corner: the picture alone. */
  small?: boolean;
  onPlaying: (playing: boolean) => void;
  /** It plays and nobody moves: what stands over the picture leaves with the controls. */
  onQuiet: (quiet: boolean) => void;
  onFailed: () => void;
}

/** One video of a pass, with our controls whether it comes from YouTube or from a file. It fills its container. */
export const PassPlayer = React.forwardRef<VideoPlayerRef, PassPlayerProps>(function PassPlayer(
  { address, poster, passVideoId, start, news, next, small = false, onPlaying, onQuiet, onFailed },
  ref,
) {
  const youtube = youTubeId(address);
  const tracking = usePassWatchTracking(passVideoId, youtube ? 'youtube' : 'html5', news);
  /** Kept from the first moment: what is known of the person's progress moves while they watch. */
  const [from] = useState(start ?? 0);
  const [resumed, setResumed] = useState(from > 0);
  const frame = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null);
  const [playing, setPlaying] = useState(false);
  /** Until it has played once, YouTube's own button starts it: some phones accept no other. */
  const [started, setStarted] = useState(false);
  const [waiting, setWaiting] = useState(true);
  const [ended, setEnded] = useState(false);
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(from);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [full, setFull] = useState(false);
  const [awake, setAwake] = useState(true);

  const sleep = useRef(0);
  const wake = useCallback(() => {
    setAwake(true);
    window.clearTimeout(sleep.current);
    sleep.current = window.setTimeout(() => setAwake(false), ASLEEP_AFTER_MS);
  }, []);
  useEffect(() => { wake(); return () => window.clearTimeout(sleep.current); }, [wake, playing]);
  const quiet = playing && !awake;
  useEffect(() => { onQuiet(quiet); return () => onQuiet(false); }, [quiet, onQuiet]);
  useEffect(() => { onPlaying(playing); return () => onPlaying(false); }, [playing, onPlaying]);
  useEffect(() => {
    const onChange = () => setFull(isFull());
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => { document.removeEventListener('fullscreenchange', onChange); document.removeEventListener('webkitfullscreenchange', onChange); };
  }, []);

  /** Known only once the video was there: it goes to that place, or will when it first plays. */
  const placed = useRef(start !== undefined);
  const owed = useRef(0);
  useEffect(() => {
    if (start === undefined || placed.current) return;
    placed.current = true;
    if (ended || start <= time) return;
    if (started) engine.current?.seek(start); else owed.current = start;
    setTime(start);
    setResumed(true);
  }, [start, started, ended, time]);

  const events: EngineEvents = {
    onReady: (ready, length) => { engine.current = ready; setDuration(length || 0); setWaiting(false); tracking.ready(length); },
    onPlay: (length) => {
      const place = owed.current;
      owed.current = 0;
      if (place) engine.current?.seek(place);
      setPlaying(true); setStarted(true); setEnded(false); setWaiting(false); if (length) setDuration(length);
      tracking.play(length, place || engine.current?.time() || (started ? 0 : from));
    },
    onPause: () => { setPlaying(false); tracking.pause(); },
    onWaiting: setWaiting,
    onTime: (position) => { setTime(position); tracking.time(position); },
    onSeeking: tracking.seeking,
    onSeeked: tracking.seeked,
    onEnd: (position) => { setPlaying(false); setWaiting(false); setEnded(true); setResumed(false); setTime(0); tracking.end(position); },
    onFailed,
  };

  const seek = (seconds: number) => {
    // They chose a place themselves.
    placed.current = true;
    owed.current = 0;
    setResumed(false);
    const to = Math.min(duration || seconds, Math.max(0, seconds));
    engine.current?.seek(to);
    setTime(to);
  };
  const toggle = () => { if (playing) engine.current?.pause(); else if (ended) again(); else engine.current?.play(); };
  const again = () => { seek(0); engine.current?.play(); setEnded(false); };
  const mute = (value: boolean) => { engine.current?.mute(value); setMuted(value); };
  const enterFull = () => { const element = frame.current as FullScreenElement | null; if (element?.requestFullscreen) void element.requestFullscreen(); else element?.webkitRequestFullscreen?.(); };
  const leaveFull = () => { if (document.exitFullscreen) void document.exitFullscreen(); else fullScreenDocument().webkitExitFullscreen?.(); };

  const controls: VideoPlayerRef = {
    play: async () => { if (ended) again(); else engine.current?.play(); },
    pause: () => engine.current?.pause(),
    paused: () => !playing,
    currentTime: (to) => { if (typeof to === 'number') { seek(to); return to; } return engine.current?.time() ?? 0; },
    muted: (value) => { if (typeof value === 'boolean') { mute(value); return value; } return muted; },
    volume: (value) => engine.current?.volume(value) ?? 1,
    on: () => undefined,
    isFullscreen: isFull,
    requestFullscreen: enterFull,
    exitFullscreen: leaveFull,
    wake,
  };
  const keys = useRef<VideoPlayerRef | null>(controls);
  keys.current = controls;
  usePlayerKeys(keys);
  useImperativeHandle(ref, () => controls);

  const hidden = small || quiet || ended;
  const Sound = muted ? VolumeX : Volume2;
  return (
    <div ref={frame} onPointerMove={wake} className="absolute inset-0 overflow-hidden bg-st-well">
      {youtube ? <YouTubeVideo id={youtube} start={from} events={events} /> : <FileVideo src={address} poster={poster} start={from} events={events} />}
      {/* Over a video that plays, a press anywhere stops it, and nothing of YouTube's opens by mistake. */}
      {started && <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => { wake(); toggle(); }} className="absolute inset-0 cursor-default" />}
      {waiting && !ended && <span className="pointer-events-none absolute inset-0 grid place-items-center text-st-fg"><Spinner className="size-9" /></span>}
      {started && !playing && !waiting && !ended && !small && (
        <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/70 text-st-fg max-sm:size-12"><Play className="size-7 fill-current max-sm:size-5" /></span>
      )}

      <span aria-hidden="true" className={cn('st-shade pointer-events-none absolute inset-x-0 bottom-0 transition-opacity duration-200', full ? 'h-32' : 'h-3/5', hidden && 'opacity-0')} />
      <div className={cn('absolute inset-x-0 bottom-0 px-3 pb-2.5 transition-[opacity,visibility] duration-200 sm:px-5', hidden && 'invisible opacity-0')}>
        <input
          type="range"
          min={0}
          max={Math.max(1, Math.floor(duration))}
          step={1}
          value={Math.floor(time)}
          disabled={!duration}
          aria-label={words.controls.place}
          aria-valuetext={formatDuration(time)}
          onChange={(event) => seek(Number(event.target.value))}
          className="block h-4 w-full cursor-pointer accent-st-fg"
        />
        <div className="mt-1 flex items-center gap-1 text-st-fg">
          <IconButton tooltip={false} label={playing ? words.controls.pause : words.controls.play} onClick={toggle} className="text-st-fg">{playing ? <Pause aria-hidden="true" className="fill-current" /> : <Play aria-hidden="true" className="fill-current" />}</IconButton>
          {next && <IconButton tooltip={false} label={words.controls.next} onClick={next.play} className="text-st-fg"><SkipForward aria-hidden="true" /></IconButton>}
          <IconButton tooltip={false} label={muted ? words.controls.unmute : words.controls.mute} onClick={() => mute(!muted)} className="text-st-fg"><Sound aria-hidden="true" /></IconButton>
          <span className="ml-1.5 text-ui-sm tabular-nums">{formatDuration(time)} <span className="text-st-fg-2">/ {formatDuration(duration)}</span></span>
          {/* On a phone the line is full: it stands over it. */}
          {resumed && <Button size="sm" variant="ghost" onClick={() => { seek(0); engine.current?.play(); }} className="text-st-fg sm:ml-1.5 max-sm:absolute max-sm:bottom-full max-sm:left-1"><RotateCcw aria-hidden="true" />{words.startOver}</Button>}
          {/* The browser's own list: it also opens over a full screen. */}
          <select
            aria-label={words.controls.speed}
            value={rate}
            onChange={(event) => { const value = Number(event.target.value); engine.current?.speed(value); setRate(value); }}
            className="ml-auto h-9 cursor-pointer appearance-none rounded-lg bg-transparent px-2.5 text-center text-ui-sm font-medium tabular-nums text-st-fg hover:bg-st-fill-hover coarse:h-11"
          >
            {RATES.map((value) => <option key={value} value={value} className="bg-st-overlay">{`${value}×`}</option>)}
          </select>
          {canBeFull() && <IconButton tooltip={false} label={full ? words.controls.leaveFull : words.controls.full} onClick={full ? leaveFull : enterFull} className="text-st-fg">{full ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}</IconButton>}
        </div>
      </div>

      {ended && !small && (
        <div className="absolute inset-0 grid place-items-center bg-black/75 p-4">
          <div className="flex max-w-full flex-col items-center gap-2.5">
            {next && <Button variant="solid" size="lg" onClick={next.play} className="max-w-full"><SkipForward aria-hidden="true" /><span className="truncate">{words.next(next.title)}</span></Button>}
            <Button variant={next ? 'ghost' : 'solid'} size="lg" onClick={again}><RotateCcw aria-hidden="true" />{words.again}</Button>
          </div>
        </div>
      )}
    </div>
  );
});
