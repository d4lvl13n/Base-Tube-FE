import React from 'react';
import { defaultStudioSettings, normalizeStudioStyle } from '../../types/thumbnailStudio';
import { channelStyles as text } from '../copy/settings';
import { Button, cn, EmptyState } from '../ui';
import { StyleSample } from './StyleSample';

const base = defaultStudioSettings().style;
/* Three looks a channel could have: sample data, not colors of the Studio. */
const SAMPLES = [
  { ...base, lettering: 'comic', primaryColor: '#111111', secondaryColor: '#ffffff', accentColor: '#ffd23f', textPosition: 'left' }, // design-check: allow sample data
  { ...base, lettering: 'heavy_block', primaryColor: '#ffffff', secondaryColor: '#111111', accentColor: '#e5383b', textPosition: 'center' }, // design-check: allow sample data
  { ...base, lettering: 'elegant_serif', primaryColor: '#f4efe6', secondaryColor: '#16302b', accentColor: '#16302b', textPosition: 'bottom' }, // design-check: allow sample data
] as const;
const PLACES = ['-mr-10 -rotate-6 translate-y-2', 'z-10', '-ml-10 rotate-6 translate-y-2'];

/** No channel style yet: what one is, shown, and the button that makes it. */
export function StylesEmpty({ onCreate }: { onCreate: () => void }) {
  return (
    <EmptyState
      title={text.emptyTitle}
      action={<Button variant="solid" data-style-id="new" onClick={onCreate}>{text.create}</Button>}
      art={
        <div aria-hidden="true" className="flex pb-6 pt-4">
          {SAMPLES.map((sample, index) => (
            <StyleSample key={sample.lettering} style={normalizeStudioStyle(sample)} className={cn('aspect-video w-36 rounded-xl shadow-st-float sm:w-44', PLACES[index])} />
          ))}
        </div>
      }
    />
  );
}
