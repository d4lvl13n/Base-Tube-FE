import React, { useState } from 'react';
import { youtubeApi } from '../../../../api/youtube';
import { hubCreatePass } from '../../../copy/hubCreatePass';
import { Button, Field, Input } from '../../../ui';
import { videoIdOf, watchAddress, type VideoRow } from './types';

const words = hubCreatePass.videos;

/** Adds a video by its link, for one the list does not show. */
export function PasteLink({ taken, focused, onAdd }: { /** The YouTube ids already in the pass. */ taken: ReadonlyArray<string | null>; focused: boolean; onAdd: (video: VideoRow) => void }) {
  const [link, setLink] = useState('');
  const [error, setError] = useState<string>();
  const [reading, setReading] = useState(false);

  const add = async () => {
    const id = videoIdOf(link);
    if (!id) { setError(words.linkWrong); return; }
    if (taken.includes(id)) { setError(words.linkTwice); return; }
    const value = watchAddress(id);
    setReading(true);
    // Without an answer from YouTube the video is still added, and its title is typed by hand.
    const facts = await youtubeApi.getVideoMetadata(value).catch(() => null);
    setReading(false);
    setLink('');
    onAdd({ value, title: facts?.title?.trim() || undefined, duration: facts?.duration, thumbnail_url: facts?.thumbnail_url });
  };

  return (
    <form noValidate className="flex items-start gap-2" onSubmit={(event) => { event.preventDefault(); if (!reading) void add(); }}>
      <Field label={words.link} error={error} className="flex-1">
        <Input type="url" inputMode="url" autoComplete="off" autoFocus={focused} value={link} placeholder={words.linkExample} onChange={({ target }) => { setLink(target.value); setError(undefined); }} />
      </Field>
      <Button type="submit" loading={reading} className="mt-[1.625rem]">{words.addLink}</Button>
    </form>
  );
}
