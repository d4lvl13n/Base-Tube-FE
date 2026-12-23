import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { thumbnailStudioApi } from '../../api/thumbnailStudio';
import { channel as copy } from '../copy/channel';
import { isShort } from '../plan/format';
import type { PlanVideo } from '../plan/readNumbers';
import { Checkbox, cn, Field, Segmented, Select, Thumb } from '../ui';
import { HANDOFF_LIMIT, type VideoFormat } from './useHandoff';

const words = copy.handoff;
type Filter = 'all' | VideoFormat;

export interface HandoffChoice { experimentId: string; change: string; video: PlanVideo; format: VideoFormat }

export interface HandoffChoicesProps {
  choices: HandoffChoice[];
  /** Video id → the suggestion chosen for it: one per video. */
  chosen: Record<string, string>;
  onChosen: (chosen: Record<string, string>) => void;
  style: string;
  onStyle: (profileId: string) => void;
  busy: boolean;
  account: string;
}

export function HandoffChoices({ choices, chosen, onChosen, style, onStyle, busy, account }: HandoffChoicesProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const styles = useQuery({ queryKey: ['thumbnail-studio', account, 'profiles'], queryFn: () => thumbnailStudioApi.profiles(), retry: false });
  const formats = (['long', 'short', 'unknown'] as const).filter((format) => choices.some((choice) => choice.format === format));
  const shown = choices.filter((choice) => filter === 'all' || choice.format === filter);
  const full = Object.keys(chosen).length >= HANDOFF_LIMIT;
  const choose = (choice: HandoffChoice, checked: boolean) => {
    const { [choice.video.videoId]: _, ...rest } = chosen;
    onChosen(checked ? { ...rest, [choice.video.videoId]: choice.experimentId } : rest);
  };

  return (
    <div className="space-y-5">
      <p className="text-ui text-st-fg-2">{words.limit}</p>
      {formats.length > 1 && (
        <Segmented
          label={words.format}
          value={filter}
          onChange={setFilter}
          options={(['all', ...formats] as Filter[]).map((value) => ({ value, label: words.formats[value] }))}
        />
      )}
      <ul className="-mx-2">
        {shown.map((choice) => {
          const { video, experimentId } = choice;
          const checked = chosen[video.videoId] === experimentId;
          return (
            <li key={`${video.videoId}:${experimentId}`}>
              <Checkbox
                checked={checked}
                disabled={busy || (full && !chosen[video.videoId])}
                onChange={(next) => choose(choice, next)}
                className={cn('items-center rounded-lg px-2 py-2 transition-colors duration-150 hover:bg-st-fill', checked && 'bg-st-fill')}
                label={(
                  <span className="flex items-center gap-3">
                    <Thumb src={video.thumbnailUrl} alt="" fit={isShort(video) ? 'contain' : 'cover'} className="w-24 shrink-0 rounded-md" />
                    <span className="min-w-0 [overflow-wrap:anywhere]">
                      <span className="line-clamp-2 font-medium text-st-fg">{video.title}</span>
                      <span className="mt-0.5 line-clamp-2 text-st-fg-2">{choice.change}</span>
                    </span>
                  </span>
                )}
              />
            </li>
          );
        })}
      </ul>
      {Boolean(styles.data?.items.length) && (
        <Field label={words.style} className="max-w-xs">
          <Select aria-label={words.style} value={style} onChange={(event) => onStyle(event.target.value)}>
            <option value="">{words.noStyle}</option>
            {styles.data!.items.map((item) => (
              // Over the plan's limit, a style can be read but not used for new work.
              <option key={item.id} value={item.id} disabled={item.readOnly}>{item.readOnly ? words.readOnly(item.name) : item.name}</option>
            ))}
          </Select>
        </Field>
      )}
    </div>
  );
}
