import React, { useId } from 'react';
import { cn } from '../../../lib/utils';
import { hubAssist } from '../../copy/hubAssist';
import { Thumb } from '../../ui';
import type { CreatedThumbnail } from './useCreatedThumbnails';

/** The created thumbnails, newest first. Radio buttons underneath: the arrow keys go through them. */
export function ChooseThumbnail({ created, value, onChange, disabled }: { created: CreatedThumbnail[]; value: string; onChange: (key: string) => void; disabled: boolean }) {
  const name = useId();
  return (
    <div role="radiogroup" aria-label={hubAssist.thumbnail.choose} className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
      {created.map((item) => {
        const chosen = item.key === value;
        return (
          <label key={item.key} className={cn('relative block cursor-pointer rounded-lg outline outline-2 outline-offset-2 outline-transparent transition-[outline-color] duration-150', chosen && 'outline-st-fg', !chosen && 'has-[:focus-visible]:outline-st-focus', disabled && 'pointer-events-none opacity-50')}>
            <input type="radio" name={name} aria-label={item.name} checked={chosen} disabled={disabled} onChange={() => onChange(item.key)} className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0" />
            <Thumb src={item.imageUrl} alt="" shape={item.format === 'short' ? 'portrait' : 'landscape'} className="pointer-events-none" />
          </label>
        );
      })}
    </div>
  );
}
