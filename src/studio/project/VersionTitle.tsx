import React, { useEffect, useRef, useState } from 'react';
import type { StudioVersion } from '../../types/thumbnailStudio';
import { project as text } from '../copy/project';
import { cn, Input } from '../ui';
import { useWorkspace } from './useWorkspace';

/** The title tested with one thumbnail. Left empty, it is the title of the video. */
export function VersionTitle({ version, className }: { version: StudioVersion; className?: string }) {
  const { title, setTitle, nameOf } = useWorkspace();
  const saved = version.title ?? '';
  const [typed, setTyped] = useState(saved);
  const left = useRef(false);
  useEffect(() => setTyped(saved), [saved, version.id]);
  return (
    <Input
      aria-label={text.versionTitle(nameOf(version))}
      placeholder={title}
      maxLength={100}
      value={typed}
      onChange={(event) => setTyped(event.target.value)}
      onBlur={() => { if (left.current) left.current = false; else void setTitle(version, typed); }}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Enter') event.currentTarget.blur();
        if (event.key === 'Escape') { event.stopPropagation(); left.current = true; setTyped(saved); event.currentTarget.blur(); }
      }}
      className={cn('truncate border-transparent font-medium placeholder:text-st-fg-2', className)}
    />
  );
}
