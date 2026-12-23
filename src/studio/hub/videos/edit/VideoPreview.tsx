import React, { useState } from 'react';
import { Play } from 'lucide-react';
import type { Video } from '../../../../types/video';
import { hubVideos } from '../../../copy/hubVideos';
import { Thumb } from '../../../ui';

const words = hubVideos.edit;
const QUALITIES = ['original', '2160p', '1440p', '1080p', '720p', '480p', '360p', '240p'] as const;

/** The best file there is to play, undefined before the processing made one. */
const fileOf = (video?: Video) => video?.video_url || QUALITIES.map((quality) => video?.video_urls?.[quality]).find(Boolean);

export interface VideoPreviewProps {
  /** Read on its own: only then does it come with its files. */
  video: Video | undefined;
  /** It couldn’t be read. */
  failed: boolean;
  cover: string | undefined;
}

/** The thumbnail, as viewers see it. Pressing it plays the video in its place. */
export function VideoPreview({ video, failed, cover }: VideoPreviewProps) {
  // Kept once started: reading the video again gives its file another address, and playing would start over.
  const [playing, setPlaying] = useState<string>();
  const [broken, setBroken] = useState(false);
  const file = fileOf(video);
  if (playing) {
    return (
      // eslint-disable-next-line jsx-a11y/media-has-caption
      <video src={playing} poster={cover} controls autoPlay playsInline aria-label={words.title} onError={() => { setPlaying(undefined); setBroken(true); }} className="aspect-video w-full rounded-lg bg-black" />
    );
  }
  return (
    <div>
      <Thumb src={cover} alt="" eager>
        {file && (
          <button type="button" aria-label={words.play} onClick={() => { setBroken(false); setPlaying(file); }} className="group absolute inset-0 grid place-items-center rounded-lg -outline-offset-2">
            <span className="grid size-11 place-items-center rounded-full bg-black/75 text-st-fg transition-transform duration-150 ease-st-out group-hover:scale-105">
              <Play aria-hidden="true" className="ml-0.5 size-5 fill-current" />
            </span>
          </button>
        )}
      </Thumb>
      {(broken || failed) && <p role="alert" className="mt-1.5 text-ui-xs text-st-danger-fg">{words.playerFailed}</p>}
    </div>
  );
}
