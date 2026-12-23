import React, { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import { hubUploads } from '../../copy/hubUploads';
import { Button, Thumb } from '../../ui';

const text = hubUploads.draft;

interface VideoStageProps {
  title: string;
  imageUrl: string | null;
  /** The video on this device, and the one on the server once it can be watched. */
  file: File | null;
  playbackUrl: string | null;
}

/** The thumbnail as viewers will see it, and the video behind it. */
export function VideoStage({ title, imageUrl, file, playbackUrl }: VideoStageProps) {
  const [playing, setPlaying] = useState<string | null>(null);
  // Some files (AVI) cannot be read by a browser: the processed video can.
  const [unreadable, setUnreadable] = useState<File | null>(null);
  const local = file && unreadable !== file ? file : null;
  // An address made from the file holds it in memory until it is given back.
  useEffect(() => () => { if (playing?.startsWith('blob:')) URL.revokeObjectURL(playing); }, [playing]);

  // The address stays the same while it plays: a renewed one would start the video again.
  const play = () => setPlaying(local ? URL.createObjectURL(local) : playbackUrl);
  const stopped = () => {
    if (playing?.startsWith('blob:')) { setUnreadable(file); setPlaying(playbackUrl); }
    else setPlaying(null);
  };

  if (playing) {
    return (
      <>
        <div className="aspect-video overflow-hidden rounded-lg bg-st-well">
          <video key={playing} src={playing} controls autoPlay playsInline aria-label={text.playing(title)} onError={stopped} className="size-full object-contain" />
        </div>
        <Button size="sm" variant="ghost" onClick={() => setPlaying(null)} className="-ml-2.5 mt-1">{text.stop}</Button>
      </>
    );
  }
  return (
    <div className="relative">
      {imageUrl ? <Thumb src={imageUrl} alt={text.thumbnailOf(title)} eager /> : <div className="aspect-video rounded-lg bg-st-well" />}
      {(local || playbackUrl) && (
        <button type="button" aria-label={text.play} onClick={play} className="group absolute inset-0 grid place-items-center rounded-lg">
          <span className="grid size-11 place-items-center rounded-full bg-black/60 text-st-fg transition-transform duration-150 ease-st-out group-hover:scale-105">
            <Play aria-hidden="true" className="ml-0.5 size-5" />
          </span>
        </button>
      )}
      {file && !local && !playbackUrl && <p role="status" className="mt-2 text-ui-xs text-st-fg-2">{text.unreadable}</p>}
    </div>
  );
}
