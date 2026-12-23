import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CornerDownLeft, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { useConfig } from '../../contexts/ConfigContext';
import { viewSessions, type ViewSession } from '../../hooks/viewSession';
import { watch } from '../copy/watch';
import { cn, IconButton, TooltipProvider } from '../ui';
import '../ui/studio.css';
import { miniPlayer, useMiniPlayer, type MiniVideo } from './miniPlayerStore';

const words = watch.mini;

/** In the corner of every page, once a video is left while it plays. */
export default function MiniPlayer() {
  const video = useMiniPlayer();
  // The page of a pass has a player of its own: two would talk at once.
  const quiet = useLocation().pathname.startsWith('/watch/');
  useEffect(() => { if (quiet) miniPlayer.close(); }, [quiet]);
  return video ? <TooltipProvider><Corner key={video.videoId} video={video} /></TooltipProvider> : null;
}

function Corner({ video }: { video: MiniVideo }) {
  const navigate = useNavigate();
  const element = useRef<HTMLVideoElement>(null);
  const session = useRef<ViewSession | null>(null);
  const seeking = useRef(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(video.muted);
  const { viewConfig } = useConfig();
  const { thresholds, updateInterval } = viewConfig;

  // The time played here counts in the visit the page started.
  useEffect(() => {
    const carried = viewSessions.carry(video.videoId, { duration: video.duration, thresholds, updateInterval });
    session.current = carried;
    return () => { carried.pause('mini'); if (session.current === carried) session.current = null; };
  }, [video.videoId, video.duration, thresholds, updateInterval]);

  useEffect(() => {
    const player = element.current;
    if (!player) return;
    player.currentTime = video.at;
    player.volume = video.volume;
    miniPlayer.locate(() => player.currentTime);
    // The browser can refuse to start alone: its button says so.
    player.play()?.catch(() => setPaused(true));
  }, [video]);

  const back = () => navigate(`/video/${video.videoId}`);
  const toggle = () => {
    const player = element.current;
    if (!player) return;
    if (player.paused) player.play()?.catch(() => undefined); else player.pause();
  };

  return (
    <section
      aria-label={words.label}
      className={cn(
        'studio st-rise group fixed bottom-[calc(1rem+var(--st-bottom-bar,0px))] right-4 z-st-nav overflow-hidden rounded-xl bg-st-overlay shadow-st-float',
        'max-md:inset-x-2 max-md:bottom-[calc(0.5rem+var(--st-bottom-bar,0px))] max-md:flex max-md:items-center md:w-[22rem]',
      )}
    >
      <button type="button" aria-label={words.back} onClick={back} className="relative block aspect-video shrink-0 bg-st-well max-md:h-16 md:w-full">
        <video
          ref={element}
          src={video.src}
          poster={video.poster}
          muted={muted}
          playsInline
          className="absolute inset-0 size-full object-contain"
          onPlaying={() => { setPaused(false); session.current?.start('mini'); }}
          onPause={() => { setPaused(true); session.current?.pause('mini'); }}
          onSeeking={() => { seeking.current = true; }}
          onSeeked={(event) => { session.current?.tick('mini', event.currentTarget.currentTime, true); seeking.current = false; }}
          onTimeUpdate={(event) => session.current?.tick('mini', event.currentTarget.currentTime, seeking.current)}
          onEnded={() => { session.current?.pause('mini'); void session.current?.finalize(); }}
        />
        <span aria-hidden="true" className="absolute inset-0 hidden place-items-center bg-black/50 opacity-0 transition-opacity duration-150 group-hover:opacity-100 md:grid"><CornerDownLeft className="size-6 text-st-fg" /></span>
      </button>
      <div className="flex min-w-0 flex-1 items-center gap-0.5 p-1.5 pl-3">
        <p className="min-w-0 flex-1 truncate text-ui-sm font-medium text-st-fg">{video.title}</p>
        <IconButton size="sm" label={paused ? words.play : words.pause} onClick={toggle}>{paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}</IconButton>
        <IconButton size="sm" label={muted ? words.unmute : words.mute} onClick={() => setMuted(!muted)} className="coarse:hidden">{muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}</IconButton>
        <IconButton size="sm" label={words.close} onClick={miniPlayer.close}><X aria-hidden="true" /></IconButton>
      </div>
    </section>
  );
}
