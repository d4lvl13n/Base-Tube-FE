import React, { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import videojs from 'video.js';
import type Player from 'video.js/dist/types/player';
import 'video.js/dist/video-js.css';
import './player.css';
import { useViewTracking } from '../../hooks/useViewTracking';
import { watch } from '../copy/watch';
import { Button } from '../ui/Button';
import { selectPlaybackSource } from './playbackSource';

interface VideoPlayerProps {
  src: string;
  video_url?: string;
  video_urls?: Record<string, string>;
  thumbnail_path: string;
  thumbnail_url?: string;
  onReady?: (player: VideoPlayerRef) => void;
  videoId: string;
  duration: number;
}

export interface VideoPlayerRef {
  play: () => Promise<void>;
  pause: () => void;
  paused: () => boolean;
  currentTime: (time?: number) => number;
  muted: (muted?: boolean) => boolean;
  volume: (volume?: number) => number;
  on: (event: string, callback: () => void) => void;
  isFullscreen: () => boolean;
  requestFullscreen: () => void;
  exitFullscreen: () => void;
  /** Someone is there: the controls come back, as when the mouse moves over the player. */
  wake: () => void;
}

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
const CONTROLS = ['playToggle', 'volumePanel', 'currentTimeDisplay', 'timeDivider', 'durationDisplay', 'progressControl', 'playbackRateMenuButton', 'pictureInPictureToggle', 'fullscreenToggle'];

/** Plays one video and counts what is really watched. It fills its container. */
const VideoPlayer = forwardRef<VideoPlayerRef, VideoPlayerProps>(function VideoPlayer(
  { src, video_url, video_urls, thumbnail_path, thumbnail_url, onReady, videoId, duration },
  ref,
) {
  const place = useRef<HTMLDivElement>(null);
  const playerRef = useRef<Player | null>(null);
  const [failed, setFailed] = useState(false);
  /** The address in the player now, so that a change of props can be seen. */
  const loadedSourceRef = useRef<string>('');
  /**
   * The pending `loadedmetadata` handler, so that a second change of source takes the first one
   * off the player: it carries the older place, and would send the viewer backwards.
   */
  const resumeHandlerRef = useRef<(() => void) | null>(null);
  /** True between `seeking` and `seeked`, so that a jump is not counted as watched. */
  const isSeekingRef = useRef(false);

  // A rendition can arrive minutes after the page, when the transcoder finishes.
  const playbackSource = useMemo(() => selectPlaybackSource({ video_url, video_urls, src }), [video_url, video_urls, src]);

  const viewTracking = useViewTracking({ videoId, videoDuration: duration });
  /**
   * The player's listeners are set once: they would keep the first render's callbacks, from before
   * the view settings had loaded. Through this ref they always call today's.
   */
  const viewTrackingRef = useRef(viewTracking);
  viewTrackingRef.current = viewTracking;

  useEffect(() => {
    if (!place.current || playerRef.current) return;
    const element = document.createElement('video');
    element.className = 'video-js vjs-big-play-centered';
    element.setAttribute('playsinline', '');
    place.current.appendChild(element);

    // A rendition, when one exists, always beats the published original.
    const source = selectPlaybackSource({ video_url, video_urls, src });
    const player = videojs(element, {
      controls: true,
      autoplay: false,
      preload: 'auto',
      fill: true,
      responsive: true,
      poster: thumbnail_url || thumbnail_path,
      playbackRates: RATES,
      errorDisplay: false,
      userActions: { hotkeys: true, doubleClick: true, click: true },
      sources: [{ src: source, type: 'video/mp4' }],
      controlBar: { children: CONTROLS, volumePanel: { inline: true } },
      inactivityTimeout: 3000,
      techOrder: ['html5'],
    });
    playerRef.current = player;
    loadedSourceRef.current = source;

    const at = (use: (time: number) => void) => {
      const time = player.currentTime();
      if (typeof time === 'number') use(time);
    };
    player.on('playing', () => viewTrackingRef.current.startTracking());
    player.on('pause', () => viewTrackingRef.current.pauseTracking());
    player.on('seeking', () => { isSeekingRef.current = true; });
    player.on('seeked', () => {
      at((time) => viewTrackingRef.current.updateWatchedDuration(time, true));
      isSeekingRef.current = false;
    });
    player.on('timeupdate', () => at((time) => viewTrackingRef.current.updateWatchedDuration(time, isSeekingRef.current)));
    player.on('ended', () => { void viewTrackingRef.current.finalize(); });
    player.on('error', () => setFailed(true));
    player.on('loadstart', () => setFailed(false));

    const controls: VideoPlayerRef = {
      // Asked before the file is known, video.js can forget: the request waits for it here.
      play: () => new Promise<void>((resolve, reject) => {
        const go = () => { Promise.resolve(player.play()).then(() => resolve(), reject); };
        if (player.readyState() > 0) go(); else player.one('loadedmetadata', go);
      }),
      pause: () => { player.pause(); },
      paused: () => player.paused(),
      currentTime: (time) => {
        if (typeof time === 'number') player.currentTime(time);
        return player.currentTime() || 0;
      },
      muted: (muted) => {
        if (typeof muted === 'boolean') player.muted(muted);
        return Boolean(player.muted());
      },
      volume: (volume) => {
        if (typeof volume === 'number') player.volume(volume);
        return player.volume() ?? 1;
      },
      on: (event, callback) => { player.on(event, callback); },
      isFullscreen: () => player.isFullscreen() || false,
      requestFullscreen: () => { void player.requestFullscreen(); },
      exitFullscreen: () => { void player.exitFullscreen(); },
      wake: () => { player.reportUserActivity(new Event('mousemove')); },
    };
    if (typeof ref === 'function') ref(controls);
    else if (ref) ref.current = controls;
    onReady?.(controls);

    return () => {
      if (!playerRef.current) return;
      void viewTrackingRef.current.finalize();
      playerRef.current.dispose();
      playerRef.current = null;
    };
    // Once: running it again would take the player down. A change of source is handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * The chosen source changed after the start. The player stays: only its file changes, at the same
   * place and playing or not as before, so a better quality landing is not a restart.
   */
  useEffect(() => {
    const player = playerRef.current;
    if (!player || !playbackSource || playbackSource === loadedSourceRef.current) return;
    const resumeAt = player.currentTime() ?? 0;
    const wasPlaying = !player.paused();
    loadedSourceRef.current = playbackSource;

    // Whatever the previous change armed is stale the moment this one starts.
    if (resumeHandlerRef.current) {
      player.off('loadedmetadata', resumeHandlerRef.current);
      resumeHandlerRef.current = null;
    }
    const onLoadedMetadata = () => {
      resumeHandlerRef.current = null;
      if (resumeAt > 0) player.currentTime(resumeAt);
      // The browser can refuse to start alone: the controls are still there.
      if (wasPlaying) player.play()?.catch(() => undefined);
    };
    resumeHandlerRef.current = onLoadedMetadata;
    player.src({ src: playbackSource, type: 'video/mp4' });
    player.one('loadedmetadata', onLoadedMetadata);
    return () => {
      if (resumeHandlerRef.current !== onLoadedMetadata) return;
      player.off('loadedmetadata', onLoadedMetadata);
      resumeHandlerRef.current = null;
    };
  }, [playbackSource]);

  const retry = () => {
    setFailed(false);
    playerRef.current?.src({ src: loadedSourceRef.current, type: 'video/mp4' });
  };

  return (
    <div className="st-player">
      <div data-vjs-player><div ref={place} className="size-full" /></div>
      {failed && (
        <div role="alert" className="studio absolute inset-0 grid place-items-center bg-st-well p-4 text-center">
          <div>
            <p className="text-ui font-medium text-st-fg">{watch.player.failed}</p>
            <Button className="mt-4" onClick={retry}>{watch.player.retry}</Button>
          </div>
        </div>
      )}
    </div>
  );
});

export default VideoPlayer;
