import React from 'react';
import { ChevronDown } from 'lucide-react';
import type { StudioBriefInputV1 } from '../../types/thumbnailStudio';
import { cn, IconButton, Popover, Segmented } from '../ui';
import { create as text } from '../copy/create';

type Mode = NonNullable<StudioBriefInputV1['conceptMode']>;
export type Quality = 'standard' | 'high';

const Line = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <p aria-hidden="true" className="mb-1.5 text-ui-sm font-medium text-st-fg">{label}</p>
    {children}
  </div>
);

export interface CreateOptionsProps {
  count: number;
  onCount: (count: number) => void;
  mode?: Mode;
  onMode?: (mode: Mode) => void;
  quality?: Quality;
  onQuality?: (quality: Quality) => void;
  disabled?: boolean;
  /** The main button beside it is grey. */
  muted?: boolean;
  /** The main button beside it is not the one of the view. */
  secondary?: boolean;
}

/** The arrow joined to the Create button: how many, how different, how fine. */
export function CreateOptions({ count, onCount, mode = 'explore', onMode, quality, onQuality, disabled, muted, secondary }: CreateOptionsProps) {
  return (
    <Popover
      label={text.options}
      side="bottom"
      align="end"
      className="w-72 space-y-4"
      trigger={
        <IconButton
          label={text.options}
          variant={secondary ? 'secondary' : 'primary'}
          disabled={disabled}
          className={cn('w-8 rounded-l-none max-sm:flex-none coarse:w-11', secondary ? '-ml-px' : 'border-l border-st-shell/20', muted && !secondary && 'border-st-shell/40 bg-st-fill-active text-st-fg-2 hover:bg-st-fill-active hover:text-st-fg')}
        >
          <ChevronDown aria-hidden="true" />
        </IconButton>
      }
    >
      <Line label={text.number}>
        <Segmented block label={text.number} value={String(count)} options={['1', '2', '3'].map((value) => ({ value, label: value }))} onChange={(value) => onCount(Number(value))} />
      </Line>
      {onMode && count > 1 && (
        <Line label={text.ideas}>
          <Segmented block label={text.ideas} value={mode} options={(['explore', 'variations'] as const).map((value) => ({ value, label: text.ideaModes[value] }))} onChange={onMode} />
        </Line>
      )}
      {quality && onQuality && (
        <Line label={text.quality}>
          <Segmented block label={text.quality} value={quality} options={(['standard', 'high'] as const).map((value) => ({ value, label: text.qualities[value] }))} onChange={onQuality} />
        </Line>
      )}
    </Popover>
  );
}
