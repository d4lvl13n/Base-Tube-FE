import React, { useId } from 'react';
import type { StudioBriefInputV1 } from '../../types/thumbnailStudio';
import { cn } from '../ui';
import { brief as text } from '../copy/brief';

type Layout = StudioBriefInputV1['layout'];
const LAYOUTS: Layout[] = ['auto', 'subject_closeup', 'object_hero', 'scene', 'comparison', 'before_after', 'minimal'];

const person = (x: number, y: number, size: number) => (
  <>
    <circle cx={x} cy={y} r={size} />
    <path d={`M${x - size * 1.9} ${y + size * 3.2}a${size * 1.9} ${size * 1.9} 0 0 1 ${size * 3.8} 0z`} />
  </>
);

/** Where the subject (light) and the words (lines) go. */
const DRAWINGS: Record<Layout, React.ReactNode> = {
  auto: <><rect x="10" y="9" width="17" height="11" rx="2" opacity="0.9" /><rect x="33" y="9" width="21" height="4" rx="2" opacity="0.45" /><rect x="33" y="17" width="13" height="4" rx="2" opacity="0.45" /><rect x="10" y="25" width="28" height="3" rx="1.5" opacity="0.45" /></>,
  subject_closeup: <>{person(20, 13, 7)}<rect x="40" y="11" width="16" height="4" rx="2" opacity="0.45" /><rect x="40" y="19" width="11" height="4" rx="2" opacity="0.45" /></>,
  object_hero: <><rect x="21" y="7" width="22" height="22" rx="4" /><ellipse cx="32" cy="31.5" rx="15" ry="1.5" opacity="0.35" /></>,
  scene: <><path d="M0 36V25l14-11 12 9 13-15 25 19v9z" opacity="0.4" /><circle cx="52" cy="8" r="3" opacity="0.6" />{person(22, 22, 3)}</>,
  comparison: <>{person(16, 14, 5)}{person(48, 14, 5)}<rect x="31.25" y="0" width="1.5" height="36" opacity="0.6" /></>,
  before_after: <><rect x="6" y="9" width="17" height="18" rx="3" opacity="0.4" /><path d="M28 18h6m-2.5-3 3 3-3 3" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" /><rect x="41" y="9" width="17" height="18" rx="3" /></>,
  minimal: <><circle cx="19" cy="18" r="5" /><rect x="31" y="16" width="16" height="4" rx="2" opacity="0.45" /></>,
};

/** How the image is arranged, chosen from drawings. */
export function CompositionPicker({ value, onChange, disabled }: { value: Layout; onChange: (layout: Layout) => void; disabled?: boolean }) {
  const name = useId();
  return (
    <fieldset disabled={disabled} className="@container min-w-0">
      <legend className="mb-1.5 text-ui-sm font-medium text-st-fg">{text.composition}</legend>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-7 [[data-narrow]_&]:grid-cols-4">
        {LAYOUTS.map((layout) => (
          <label key={layout} className="group relative cursor-pointer text-center">
            <input type="radio" name={name} value={layout} checked={value === layout} onChange={() => onChange(layout)} className="peer absolute inset-0 size-full cursor-pointer appearance-none opacity-0" />
            <span
              className={cn(
                'grid aspect-video place-items-center overflow-hidden rounded-md bg-st-well text-st-fg-3 outline outline-2 -outline-offset-1 outline-transparent transition-[outline-color,color] duration-150',
                'group-hover:text-st-fg-2 peer-checked:text-st-fg peer-checked:outline-st-fg peer-focus-visible:outline-offset-2 peer-focus-visible:outline-st-focus',
              )}
            >
              <svg aria-hidden="true" viewBox="0 0 64 36" fill="currentColor" className="size-full">{DRAWINGS[layout]}</svg>
            </span>
            <span className={cn('mt-1.5 block truncate text-ui-xs', value === layout ? 'text-st-fg' : 'text-st-fg-2')}>{text.compositions[layout]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
