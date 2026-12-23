import { useEffect, useState } from 'react';

const WIDTH = 640;
/** A file the browser can neither read nor refuse must not hold back the next ones. */
const GIVE_UP_MS = 8_000;

/** A still image of a video file, one second in. Null when the browser cannot read the format. */
function takeFrame(file: File): Promise<Blob | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    const finish = (frame: Blob | null) => {
      window.clearTimeout(timer);
      video.onloadedmetadata = null;
      video.onseeked = null;
      video.onerror = null;
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
      resolve(frame);
    };
    const timer = window.setTimeout(() => finish(null), GIVE_UP_MS);
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.onerror = () => finish(null);
    video.onloadedmetadata = () => { video.currentTime = Math.min(1, (video.duration || 0) / 4); };
    video.onseeked = () => {
      const canvas = document.createElement('canvas');
      canvas.width = WIDTH;
      canvas.height = Math.round((video.videoHeight / Math.max(1, video.videoWidth)) * WIDTH) || Math.round((WIDTH * 9) / 16);
      canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(finish, 'image/jpeg', 0.8);
    };
    video.src = url;
  });
}

// One file at a time, and once per file: fifty videos decoded together would freeze the page.
const frames = new WeakMap<File, Promise<Blob | null>>();
let last: Promise<unknown> = Promise.resolve();
function frameOf(file: File): Promise<Blob | null> {
  const known = frames.get(file);
  if (known) return known;
  const frame = last.then(() => takeFrame(file)).catch(() => null);
  frames.set(file, frame);
  last = frame;
  return frame;
}

/** The address of a still image of a video that is on this device. */
export function useVideoFrame(file: File | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) return undefined;
    let left = false;
    let made: string | null = null;
    void frameOf(file).then((frame) => {
      if (left || !frame) return;
      made = URL.createObjectURL(frame);
      setUrl(made);
    });
    return () => { left = true; setUrl(null); if (made) URL.revokeObjectURL(made); };
  }, [file]);
  return url;
}
