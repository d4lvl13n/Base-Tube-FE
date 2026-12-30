import React, { useState } from 'react';
import { X } from 'lucide-react';
import { getYouTubeID, youtubeApi } from '../../../../api/youtube';
import { hubPasses } from '../../../copy/hubPasses';
import { Button, Field, IconButton, Input } from '../../../ui';
import { DescriptionField } from '../InPlace';
import type { ChosenVideo } from './youtube';

const words = hubPasses.picker;

export interface PasteLinkProps {
  chosen: readonly ChosenVideo[];
  taken: ReadonlySet<string>;
  onAdd: (video: ChosenVideo) => void;
}

/** A video by its link, for one the list does not show. */
export function PasteLink({ chosen, taken, onAdd }: PasteLinkProps) {
  const [link, setLink] = useState('');
  const [error, setError] = useState<string>();
  const [reading, setReading] = useState(false);

  const add = async (event: React.FormEvent) => {
    event.preventDefault();
    const url = link.trim();
    const id = getYouTubeID(url);
    if (!id) return setError(words.badLink);
    if (taken.has(id) || chosen.some((video) => video.id === id)) return setError(taken.has(id) ? words.alreadyIn : words.sameLink);
    setReading(true);
    // Its title is a help, not a condition: without it the video can still be added.
    const title = await youtubeApi.getVideoMetadata(url).then((answer) => answer.title || '', () => '');
    setReading(false);
    setLink('');
    onAdd({ id, url, title, pasted: true });
  };
  return (
    <form noValidate onSubmit={(event) => void add(event)}>
      <Field label={words.link} info={words.linkInfo} error={error}>
        <Input type="url" inputMode="url" autoComplete="off" spellCheck={false} value={link} onChange={(event) => { setLink(event.target.value); setError(undefined); }} />
      </Field>
      <Button type="submit" className="mt-2" loading={reading} disabled={!link.trim()}>{words.addLink}</Button>
    </form>
  );
}

/** The videos that came by their link: their titles can be corrected before they are added. */
export function PastedVideos({ videos, describe, onChange, onRemove }: { videos: readonly ChosenVideo[]; /** A description can be written too. */ describe: boolean; onChange: (video: ChosenVideo) => void; onRemove: (id: string) => void }) {
  if (!videos.length) return null;
  return (
    <ul aria-label={words.pasted} className="space-y-3">
      {videos.map((video, index) => (
        <li key={video.id} className="space-y-1.5">
          <div className="flex items-end gap-2">
            <Field label={words.titleOf(index + 1)} className="flex-1">
              <Input value={video.title} placeholder={video.url} onChange={(event) => onChange({ ...video, title: event.target.value })} />
            </Field>
            <IconButton label={words.removeLink(video.title || video.url)} onClick={() => onRemove(video.id)}><X aria-hidden="true" /></IconButton>
          </div>
          {describe && <DescriptionField title={video.title || video.url} value={video.description} onChange={(description) => onChange({ ...video, description })} />}
        </li>
      ))}
    </ul>
  );
}
