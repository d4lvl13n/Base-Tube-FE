import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import { compose } from '../copy/compose';
import { Button, IconButton, Notice, Thumb } from '../ui';
import { formatDuration } from '../video';
import { FilmStrip } from './FilmStrip';
import { clamp } from './geometry';
import { still } from './film';

const text = compose.picker;
/** About one frame. */
const STEP = 0.04;

interface Pick { time: number; url: string; file: File }

export interface FilmPanelProps {
  film: File;
  /** How many frames can be used. */
  room: number;
  sending: boolean;
  onUse: (frames: File[]) => void;
  onOther: () => void;
  /** The browser cannot play this file. */
  onUnreadable: () => void;
}

/** A video of the creator's computer: go through it, pick its best moments. It is read here and never sent. */
export function FilmPanel({ film, room, sending, onUse, onOther, onUnreadable }: FilmPanelProps) {
  const player = useRef<HTMLVideoElement>(null);
  const wanted = useRef<number | null>(null);
  const [url, setUrl] = useState('');
  const [length, setLength] = useState(0);
  const [now, setNow] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [taking, setTaking] = useState(false);
  const [missed, setMissed] = useState(false);
  const [picks, setPicks] = useState<Pick[]>([]);
  const kept = useRef(picks);
  kept.current = picks;

  useEffect(() => {
    const address = URL.createObjectURL(film);
    setUrl(address);
    return () => URL.revokeObjectURL(address);
  }, [film]);
  useEffect(() => () => kept.current.forEach((pick) => URL.revokeObjectURL(pick.url)), []);
  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function follow() {
      if (player.current) setNow(player.current.currentTime);
      frame = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const measure = () => {
    const video = player.current!;
    // Some screen recordings do not say how long they are: their end has to be reached once.
    if (video.duration === Infinity) { video.currentTime = Number.MAX_SAFE_INTEGER; return; }
    if (!(video.duration > 0)) return;
    setLength(video.duration);
    video.currentTime = 0;
  };
  const go = (to: number) => {
    const video = player.current;
    if (!video || !length) return;
    const at = clamp(to, 0, length);
    video.pause();
    setNow(at);
    // One jump at a time, or a long video shows nothing until the pointer stops.
    if (video.seeking) wanted.current = at;
    else video.currentTime = at;
  };
  const arrived = () => {
    if (wanted.current === null) return;
    player.current!.currentTime = wanted.current;
    wanted.current = null;
  };
  const toggle = () => {
    const video = player.current;
    if (!video || !length) return;
    if (video.paused) video.play().catch(() => undefined);
    else video.pause();
  };
  const pick = async () => {
    const video = player.current!;
    video.pause();
    setTaking(true);
    setMissed(false);
    try {
      while (video.seeking || wanted.current !== null) await new Promise((done) => video.addEventListener('seeked', done, { once: true }));
      const time = video.currentTime;
      const file = await still(video, film.name, time);
      setPicks((was) => [...was, { time, file, url: URL.createObjectURL(file) }]);
    } catch { setMissed(true); }
    setTaking(false);
  };
  const drop = (gone: Pick) => {
    URL.revokeObjectURL(gone.url);
    setPicks((was) => was.filter((one) => one !== gone));
  };

  return (
    <div className="space-y-3">
      <video
        ref={player}
        src={url || undefined}
        preload="auto"
        playsInline
        aria-label={film.name}
        onLoadedMetadata={(event) => { if (event.currentTarget.videoWidth) measure(); else onUnreadable(); }}
        onDurationChange={() => { if (!length && player.current!.readyState > 0) measure(); }}
        onError={() => { if (url) onUnreadable(); }}
        onSeeked={arrived}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onClick={toggle}
        className="aspect-video max-h-[42dvh] w-full rounded-lg bg-st-well object-contain"
      />
      <FilmStrip url={url} length={length} now={now} step={STEP} marks={picks.map((one) => one.time)} onGo={go} />
      <div className="flex flex-wrap items-center gap-1">
        <IconButton size="sm" label={text.back} disabled={!length} onClick={() => go(now - STEP)}><ChevronLeft aria-hidden="true" /></IconButton>
        <IconButton size="sm" label={playing ? text.pause : text.play} disabled={!length} onClick={toggle}>{playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}</IconButton>
        <IconButton size="sm" label={text.forward} disabled={!length} onClick={() => go(now + STEP)}><ChevronRight aria-hidden="true" /></IconButton>
        <span className="ml-1.5 text-ui-sm tabular-nums text-st-fg-2">{text.momentAt(formatDuration(now), formatDuration(length))}</span>
        <Button className="ml-auto" loading={taking} disabled={!length || picks.length >= room || sending} onClick={() => void pick()}>{text.pick}</Button>
      </div>
      {missed && <Notice tone="danger">{compose.errors.shot}</Notice>}
      <ul aria-label={text.picked} className="grid grid-cols-4 gap-2">
        {picks.map((one) => {
          const time = formatDuration(one.time);
          return (
            <li key={one.url}>
              <button type="button" aria-label={text.removePicked(time)} disabled={sending} onClick={() => drop(one)} className="group/pick relative block w-full rounded-lg">
                <Thumb src={one.url} alt={text.pickedAt(time)} eager />
                <span aria-hidden="true" className="absolute bottom-1 left-1 rounded bg-black/75 px-1 text-ui-xs tabular-nums text-white">{time}</span>
                <span aria-hidden="true" className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-black/75 text-white transition-colors duration-150 group-hover/pick:bg-black"><X className="size-3.5" /></span>
              </button>
            </li>
          );
        })}
        {Array.from({ length: Math.max(0, room - picks.length) }, (_, index) => <li key={index} aria-hidden="true" className="aspect-video rounded-lg bg-st-fill" />)}
      </ul>
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button variant="solid" loading={sending} disabled={!picks.length || taking} onClick={() => onUse(picks.map((one) => one.file))}>{text.addFrames(picks.length)}</Button>
        <Button variant="ghost" disabled={sending} onClick={onOther}>{text.otherFilm}</Button>
      </div>
    </div>
  );
}
