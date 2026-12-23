import React, { useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useConfig } from '../../../contexts/ConfigContext';
import { viewSessions } from '../../../hooks/viewSession';
import type { Video } from '../../../types/video';
import { miniPlayer, type MiniVideo } from '../../player/miniPlayerStore';
import { selectPlaybackSource } from '../../player/playbackSource';
import VideoPlayer, { type VideoPlayerRef } from '../../player/VideoPlayer';
import { coverOf } from '../../video';
import { isWatchPath } from '../nav';
import { usePlayerKeys } from './usePlayerKeys';

/** The player of the page, and the hand-over with the mini player: one visit, whichever of them plays. */
export function StagePlayer({ video, onReady }: { video: Video; onReady: (player: VideoPlayerRef) => void }) {
  const id = String(video.id);
  const location = useLocation();
  // The address changes with the panel: only how the page was opened counts.
  const pressed = useRef(location.key !== 'default');
  const { viewConfig } = useConfig();
  const player = useRef<VideoPlayerRef | null>(null);
  /** What the mini player gives back, once per visit. */
  const taken = useRef<MiniVideo | null>();
  const latest = useRef({ video, viewConfig });
  latest.current = { video, viewConfig };
  usePlayerKeys(player);

  const start = (ready: VideoPlayerRef) => {
    player.current = ready;
    onReady(ready);
    if (taken.current === undefined) taken.current = miniPlayer.takeBack(id);
    const resumed = taken.current;
    if (resumed) {
      ready.currentTime(resumed.at);
      ready.volume(resumed.volume);
      ready.muted(resumed.muted);
    }
    // A press on this site opened the video: it starts. An address opened from elsewhere waits for the person.
    if (resumed || pressed.current) ready.play().catch(() => undefined);
  };

  // Before the player is taken down: left while playing, the video goes on in the corner, unless another one was chosen.
  useLayoutEffect(() => () => {
    const leaving = player.current;
    const { video: left, viewConfig: { thresholds, updateInterval } } = latest.current;
    if (!leaving || leaving.paused() || isWatchPath(window.location.pathname)) return;
    const at = leaving.currentTime();
    viewSessions.carry(id, { duration: left.duration, thresholds, updateInterval });
    miniPlayer.open({ videoId: id, title: left.title, src: selectPlaybackSource(left), poster: coverOf(left), duration: left.duration, at, muted: leaving.muted(), volume: leaving.volume() });
  }, [id]);

  return <VideoPlayer onReady={start} videoId={id} duration={video.duration} src={video.video_url ?? ''} video_url={video.video_url} video_urls={video.video_urls} thumbnail_path="" thumbnail_url={coverOf(video)} />;
}
