import React, { useState } from 'react';
import { ArrowDown, ArrowUp, ExternalLink, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { hubCreatePass } from '../../../copy/hubCreatePass';
import { IconButton, Input, Menu, MenuItem, MenuSeparator } from '../../../ui';
import { DescriptionField } from '../InPlace';
import { chosenVideos } from './passVideos';
import { VideoFacts } from './SavedVideos';
import type { VideoRow } from './types';

const words = hubCreatePass.videos;

export interface ChosenVideosProps {
  rows: VideoRow[];
  onChange: (next: (rows: VideoRow[]) => VideoRow[]) => void;
}

const moved = (rows: VideoRow[], from: number, to: number) => {
  const next = [...rows];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

/** The videos of the new pass, in the order customers get them. */
export function ChosenVideos({ rows, onChange }: ChosenVideosProps) {
  const edit = (address: string, changes: Partial<VideoRow>) => onChange((now) => now.map((row) => (row.value === address ? { ...row, ...changes } : row)));
  return (
    <section aria-labelledby="pass-videos">
      <h2 id="pass-videos" className="mb-3 text-title font-semibold text-st-fg">{words.chosen}</h2>
      <ol className="space-y-1">
        {chosenVideos(rows, words.numbered).map((video, index) => {
          const row = rows[index];
          return (
            <li key={video.key} className="flex min-h-16 items-start gap-3 py-1">
              <VideoFacts video={video} below={<DescriptionField title={video.title} value={row.description} onChange={(description) => edit(row.value, { description })} />}><VideoTitle title={row.title} position={index + 1} onChange={(title) => edit(row.value, { title })} /></VideoFacts>
              <Menu label={words.actions(video.title)} trigger={<IconButton label={words.actions(video.title)} tooltip={false}><MoreHorizontal aria-hidden="true" /></IconButton>}>
                <MenuItem icon={<ArrowUp aria-hidden="true" />} disabled={index === 0} onSelect={() => onChange((now) => moved(now, index, index - 1))}>{words.earlier}</MenuItem>
                <MenuItem icon={<ArrowDown aria-hidden="true" />} disabled={index === rows.length - 1} onSelect={() => onChange((now) => moved(now, index, index + 1))}>{words.later}</MenuItem>
                <MenuItem icon={<ExternalLink aria-hidden="true" />} onSelect={() => window.open(row.value, '_blank', 'noopener,noreferrer')}>{words.watch}</MenuItem>
                <MenuSeparator />
                <MenuItem icon={<Trash2 aria-hidden="true" />} onSelect={() => onChange((now) => now.filter((item) => item.value !== row.value))}>{words.remove}</MenuItem>
              </Menu>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/**
 * The title customers will see, changed where it is read: Enter or leaving keeps it, Escape gives
 * the old one back. Without one from YouTube, it is asked for at once.
 */
function VideoTitle({ title, position, onChange }: { title: string | undefined; position: number; onChange: (title: string) => void }) {
  const [typed, setTyped] = useState<string | null>(null);
  const keep = () => {
    const next = typed?.trim();
    setTyped(null);
    if (next && next !== title) onChange(next);
  };
  if (title && typed === null) {
    return (
      <button type="button" aria-label={words.rename(title)} title={title} onClick={() => setTyped(title)} className="-ml-1.5 flex h-8 max-w-full items-center gap-2 rounded-lg px-1.5 text-ui font-medium text-st-fg transition-colors duration-150 hover:bg-st-fill coarse:h-11">
        <span className="truncate">{title}</span>
        <Pencil aria-hidden="true" className="size-3.5 shrink-0 text-st-fg-3" />
      </button>
    );
  }
  return (
    <Input
      autoFocus={Boolean(title)}
      aria-label={words.titleOf(position)}
      value={typed ?? ''}
      placeholder={words.titleExample}
      onFocus={(event) => event.target.select()}
      onChange={({ target }) => setTyped(target.value)}
      onBlur={keep}
      onKeyDown={(event) => {
        if (event.key === 'Enter') { event.preventDefault(); keep(); }
        if (event.key === 'Escape') { event.stopPropagation(); setTyped(null); }
      }}
    />
  );
}
