import React, { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { StudioOperationItem, StudioProject, StudioVersion } from '../../types/thumbnailStudio';
import { batch as text } from '../copy/compose';
import { project as projectText } from '../copy/project';
import { ImageChecks } from '../project/ImageChecks';
import { Button, cn, IconButton, MakingTile, Popover, Thumb, type ThumbShape } from '../ui';
import { firstSlots, needsALook, slotsOf } from './batch';
import { Tick } from './BatchPicker';
import type { Batch } from './useBatch';

const { making } = projectText;
const STAGES: Partial<Record<StudioOperationItem['state'], string>> = {
  queued: making.waiting, preparing: making.preparing, dispatching: making.creating, finalizing: making.saving, succeeded: making.saving, outcome_unknown: making.checking,
};
const GRID: Record<ThumbShape, string> = { landscape: 'grid-cols-2 sm:grid-cols-4', portrait: 'grid-cols-3 sm:grid-cols-6' };
const JUST_MADE = 60_000;

/** A video's thumbnails: the ones being made appear in their place, and the ones to download are ticked. */
export function BatchThumbnails({ batch, project }: { batch: Batch; project: StudioProject }) {
  const [all, setAll] = useState(false);
  const slots = slotsOf(project, batch.operation.operations);
  const shown = all ? slots : firstSlots(slots, batch.picked.of(project));
  if (!slots.length) return null;
  const format = project.currentRevision.brief.outputFormat;
  return (
    <div className="mt-4 space-y-3">
      <ul aria-label={text.versions(project.name)} className={cn('grid gap-3', GRID[format])}>
        {shown.map((slot) => (
          <li key={slot.key}>
            {'version' in slot
              ? <Version batch={batch} project={project} version={slot.version} index={slots.indexOf(slot) + 1} />
              : <MakingTile shape={format} label={STAGES[slot.making.state] || making.creating} />}
          </li>
        ))}
      </ul>
      {(slots.length > shown.length || (project.versionsNextCursor && (all || slots.length === shown.length))) && (
        <p>
          {slots.length > shown.length
            ? <Button size="sm" variant="ghost" className="-ml-2.5" onClick={() => setAll(true)}>{text.showAll(slots.length - shown.length)}</Button>
            : <Link className="text-ui-sm text-st-fg-2 underline underline-offset-2 hover:text-st-fg" to={`/ai-thumbnails/projects/${project.id}`}>{text.older}</Link>}
        </p>
      )}
    </div>
  );
}

function Version({ batch, project, version, index }: { batch: Batch; project: StudioProject; version: StudioVersion; index: number }) {
  const on = batch.picked.of(project).includes(version.id);
  return (
    <div className="relative">
      <button
        type="button"
        aria-pressed={on}
        aria-label={text.select(index)}
        disabled={!on && batch.picked.full}
        onClick={() => batch.picked.toggle(project, version.id)}
        className={cn('group relative block w-full rounded-lg transition-[box-shadow,opacity] duration-150 disabled:opacity-45', on && 'shadow-[0_0_0_2px_rgb(var(--st-raised)),0_0_0_4px_rgb(var(--st-fg))]')}
      >
        <Thumb src={version.asset?.url} alt="" shape={version.outputFormat || project.currentRevision.brief.outputFormat} fresh={Date.now() - Date.parse(version.createdAt) < JUST_MADE} />
        <Tick on={on} className="absolute right-2 top-2" />
      </button>
      {needsALook(version, batch.checking) && (
        <Popover
          label={text.check}
          className="w-80 p-0"
          trigger={<IconButton size="sm" label={text.check} className="absolute left-1.5 top-1.5 size-7 rounded-full bg-st-shell/80 text-st-warning-fg hover:bg-st-shell hover:text-st-warning-fg coarse:left-1 coarse:top-1 coarse:size-10"><TriangleAlert aria-hidden="true" /></IconButton>}
        >
          <ImageChecks version={version} checking={batch.checking} />
        </Popover>
      )}
    </div>
  );
}
