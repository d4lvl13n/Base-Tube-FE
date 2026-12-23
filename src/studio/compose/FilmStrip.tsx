import React, { useEffect, useRef } from 'react';
import { compose } from '../copy/compose';
import { formatDuration } from '../video';
import { cover } from './film';

const TILES = 10;
const TILE = { width: 142, height: 96 };

export interface FilmStripProps {
  url: string;
  length: number;
  now: number;
  step: number;
  /** The moments already picked. */
  marks: number[];
  onGo: (time: number) => void;
}

/** The whole video in ten small images: dragging along them goes through it. */
export function FilmStrip({ url, length, now, step, marks, onGo }: FilmStripProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!url || !length) return;
    // A second player, never shown: the first one stays where the creator is.
    const reel = document.createElement('video');
    const once = (name: string) => new Promise((done) => reel.addEventListener(name, done, { once: true }));
    let stopped = false;
    const paint = async () => {
      reel.muted = true;
      reel.preload = 'auto';
      reel.playsInline = true;
      const loaded = once('loadeddata');
      reel.src = url;
      await loaded;
      for (let tile = 0; tile < TILES && !stopped; tile++) {
        const arrived = once('seeked');
        reel.currentTime = (length * (tile + 0.5)) / TILES;
        await arrived;
        const pen = canvas.current?.getContext('2d');
        if (pen && !stopped) cover(pen, reel, tile * TILE.width, TILE.width, TILE.height);
      }
    };
    void paint();
    return () => { stopped = true; reel.removeAttribute('src'); reel.load(); };
  }, [url, length]);

  const at = (time: number) => ({ left: `${length ? Math.min(100, (time / length) * 100) : 0}%` });
  return (
    <div className="relative h-12 overflow-hidden rounded-lg bg-st-well has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-st-focus">
      <canvas ref={canvas} aria-hidden="true" width={TILES * TILE.width} height={TILE.height} className="absolute inset-0 size-full" />
      {marks.map((time) => <span key={time} aria-hidden="true" className="absolute bottom-1 size-1.5 -translate-x-1/2 rounded-full bg-st-fg shadow-[0_0_0_1px_rgb(0_0_0/0.5)]" style={at(time)} />)}
      <span aria-hidden="true" className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-st-fg shadow-[0_0_0_1px_rgb(0_0_0/0.5)]" style={at(now)} />
      {/* Wider than the strip by the slider's own thumb, so the line stands exactly under the pointer. */}
      <input
        type="range"
        aria-label={compose.picker.moment}
        aria-valuetext={formatDuration(now)}
        min={0}
        max={length || 1}
        step={step}
        value={now}
        disabled={!length}
        onChange={(event) => onGo(Number(event.target.value))}
        className="absolute inset-y-0 -left-2 h-full w-[calc(100%+1rem)] cursor-ew-resize opacity-0"
      />
    </div>
  );
}
