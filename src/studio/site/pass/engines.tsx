import React, { useEffect, useRef } from 'react';
import { loadYouTube, type YouTubePlayer } from './youtube';

/** What the controls ask of a video, wherever its file is. */
export interface Engine {
  play: () => void;
  pause: () => void;
  seek: (seconds: number) => void;
  time: () => number;
  mute: (muted: boolean) => void;
  volume: (volume?: number) => number;
  speed: (rate: number) => void;
}

/** What a video says of itself. */
export interface EngineEvents {
  onReady: (engine: Engine, duration: number) => void;
  onPlay: (duration: number) => void;
  onPause: () => void;
  onWaiting: (waiting: boolean) => void;
  onTime: (position: number) => void;
  /** A jump starts, and where it landed. */
  onSeeking: () => void;
  onSeeked: (position: number) => void;
  onEnd: (position: number) => void;
  onFailed: () => void;
}

const POLL_MS = 1000;
/** YouTube's words for what a video is doing. */
const STATE = { ended: 0, playing: 1, paused: 2, buffering: 3 };

/** A video that stays on YouTube. Its own buttons are away: ours are drawn over it. */
export function YouTubeVideo({ id, start = 0, events }: { id: string; /** Where it starts, in seconds: asked before it plays, so that a phone that waits for a press knows it too. */ start?: number; events: EngineEvents }) {
  const place = useRef<HTMLDivElement>(null);
  const latest = useRef(events);
  latest.current = events;
  const first = useRef(start);
  useEffect(() => {
    const host = place.current;
    if (!host) return;
    // YouTube replaces the element it is given: this one is ours to lose, not React's.
    const target = document.createElement('div');
    target.className = 'size-full';
    host.appendChild(target);
    let player: YouTubePlayer | null = null;
    let gone = false;
    let poll = 0;
    const stop = () => { window.clearInterval(poll); poll = 0; };
    // YouTube never says where it is: it is asked every second, while someone can see it.
    const follow = () => {
      if (poll) return;
      poll = window.setInterval(() => {
        if (document.visibilityState !== 'hidden' && player) latest.current.onTime(player.getCurrentTime() || 0);
      }, POLL_MS);
    };
    loadYouTube().then((api) => {
      if (gone) return;
      player = new api.Player(target, {
        videoId: id,
        width: '100%',
        height: '100%',
        playerVars: { autoplay: 1, controls: 0, rel: 0, modestbranding: 1, fs: 0, disablekb: 1, iv_load_policy: 3, ...(first.current > 0 ? { start: Math.floor(first.current) } : {}), origin: window.location.origin },
        events: {
          onReady: ({ target: ready }) => {
            latest.current.onReady({
              play: () => ready.playVideo(),
              pause: () => ready.pauseVideo(),
              seek: (seconds) => { latest.current.onSeeking(); ready.seekTo(seconds, true); },
              time: () => ready.getCurrentTime() || 0,
              mute: (muted) => { if (muted) ready.mute(); else ready.unMute(); },
              volume: (volume) => { if (volume !== undefined) ready.setVolume(volume * 100); return ready.getVolume() / 100; },
              speed: (rate) => ready.setPlaybackRate(rate),
            }, ready.getDuration() || 0);
            ready.playVideo();
          },
          onStateChange: ({ data, target: now }) => {
            const { onPlay, onPause, onWaiting, onEnd } = latest.current;
            onWaiting(data === STATE.buffering);
            if (data === STATE.playing) { follow(); onPlay(now.getDuration() || 0); }
            if (data === STATE.paused) { stop(); onPause(); }
            if (data === STATE.ended) { stop(); onEnd(now.getCurrentTime() || 0); }
          },
          onError: () => { stop(); latest.current.onFailed(); },
        },
      });
    }, () => { if (!gone) latest.current.onFailed(); });
    return () => { gone = true; stop(); player?.destroy(); host.replaceChildren(); };
  }, [id]);
  return <div ref={place} className="absolute inset-0" />;
}

/** A video whose file we are given. */
export function FileVideo({ src, poster, start = 0, events }: { src: string; poster?: string; start?: number; events: EngineEvents }) {
  const element = useRef<HTMLVideoElement>(null);
  const { onReady, onPlay, onPause, onWaiting, onTime, onSeeking, onSeeked, onEnd, onFailed } = events;
  const engine = (video: HTMLVideoElement): Engine => ({
    play: () => { video.play()?.catch(() => undefined); },
    pause: () => video.pause(),
    seek: (seconds) => { video.currentTime = seconds; },
    time: () => video.currentTime,
    mute: (muted) => { video.muted = muted; },
    volume: (volume) => { if (volume !== undefined) video.volume = volume; return video.volume; },
    speed: (rate) => { video.playbackRate = rate; },
  });
  return (
    <video
      ref={element}
      src={src}
      poster={poster}
      autoPlay
      playsInline
      className="absolute inset-0 size-full object-contain"
      onLoadedMetadata={({ currentTarget }) => { if (start > 0) currentTarget.currentTime = start; onReady(engine(currentTarget), currentTarget.duration); }}
      onPlaying={({ currentTarget }) => { onWaiting(false); onPlay(currentTarget.duration); }}
      onPause={onPause}
      onWaiting={() => onWaiting(true)}
      onCanPlay={() => onWaiting(false)}
      onSeeking={onSeeking}
      onSeeked={({ currentTarget }) => onSeeked(currentTarget.currentTime)}
      onTimeUpdate={({ currentTarget }) => onTime(currentTarget.currentTime)}
      onEnded={({ currentTarget }) => onEnd(currentTarget.currentTime)}
      onError={onFailed}
    />
  );
}
