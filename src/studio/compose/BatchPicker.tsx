import React, { useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { studioError, thumbnailStudioApi } from '../../api/thumbnailStudio';
import { projectCover } from '../../hooks/useStudioProjects';
import type { StudioProjectSummary } from '../../types/thumbnailStudio';
import { common } from '../copy/common';
import { batch as text } from '../copy/compose';
import { library } from '../copy/library';
import { EmptyLibrary, WallThumb } from '../library/Wall';
import { Button, cn, Dialog, LoadError, Page, PageHeader, Skeleton } from '../ui';
import { BATCH_LIMIT, pairGap } from './batch';

const GRID = 'grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3';

/** The creator's projects, to tick up to three. */
export function useBatchProjects(account: string) {
  const list = useInfiniteQuery({
    queryKey: ['thumbnail-studio', account, 'batch-projects'],
    queryFn: ({ pageParam }) => thumbnailStudioApi.projects({ cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor || undefined,
    retry: false,
  });
  return { ...list, projects: list.data?.pages.flatMap((page) => page.items) ?? [] };
}

type List = ReturnType<typeof useBatchProjects>;
interface PickerProps {
  list: List;
  picked: string[];
  /** Chosen videos already read: they may be further down the list than its first page. */
  known?: StudioProjectSummary[];
  onPick: (ids: string[]) => void;
  disabled?: boolean;
  className?: string;
}

/** The ticked videos in the order they were ticked: the first one with a channel sets it. */
const chosenOf = ({ list, picked, known = [] }: Pick<PickerProps, 'list' | 'picked' | 'known'>) =>
  picked.flatMap((id) => [...known, ...list.projects].find((project) => project.id === id) ?? []);

/** Before any price: how many of the ticked videos can have new thumbnails, and what happens to the others. */
function Outcome({ className, ...props }: Pick<PickerProps, 'list' | 'picked' | 'known' | 'className'>) {
  const chosen = chosenOf(props);
  const left = chosen.flatMap((project) => pairGap(project, chosen) ?? []);
  if (chosen.length < 2) return null;
  return (
    <p role="status" className={cn('text-ui-sm text-st-fg-2', className)}>
      {text.add.outcome(chosen.length - left.length, chosen.length)}
      {left.includes('link') && ` ${text.add.canLink}`}
    </p>
  );
}

/** Projects as pictures with a tick. Any three go together; one that new thumbnails cannot be created for says so. */
function Picker({ list, picked, known, onPick, disabled, className }: PickerProps) {
  const chosen = chosenOf({ list, picked, known });
  const failed = list.error ? studioError(list.error).message : null;
  const full = picked.length >= BATCH_LIMIT;
  if (list.isPending) return <PickerSkeleton className={className} />;
  return (
    <>
      <ul className={cn(GRID, className)}>
        {list.projects.map((project) => {
          const on = picked.includes(project.id);
          return (
            <Choice
              key={project.id}
              project={project}
              on={on}
              gap={pairGap(project, on ? chosen : [...chosen, project])}
              disabled={disabled || (!on && full)}
              onChange={() => onPick(on ? picked.filter((id) => id !== project.id) : [...picked, project.id])}
            />
          );
        })}
      </ul>
      {(failed || list.hasNextPage) && (
        <div className="mt-6 flex justify-center">
          {failed
            ? <LoadError className="w-full" retrying={list.isFetching} onRetry={() => void (list.data ? list.fetchNextPage() : list.refetch())}>{failed}</LoadError>
            : <Button loading={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>{common.showMore}</Button>}
        </div>
      )}
    </>
  );
}

function Choice({ project, on, gap, disabled, onChange }: { project: StudioProjectSummary; on: boolean; gap: ReturnType<typeof pairGap>; disabled: boolean; onChange: () => void }) {
  const cover = projectCover(project);
  const note = gap ? (cover ? text.add.only : text.add.needs)[gap] : project.youtubeChannelId ? null : text.add.noLink;
  return (
    <li>
      <label className={cn('group relative block cursor-pointer rounded-lg transition-opacity duration-150 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-st-focus', disabled && 'cursor-default opacity-45')}>
        <input type="checkbox" className="absolute inset-0 z-10 size-full cursor-[inherit] appearance-none opacity-0" aria-label={project.name} aria-describedby={note ? `batch-gap-${project.id}` : undefined} checked={on} disabled={disabled} onChange={onChange} />
        <span className={cn('relative block rounded-lg transition-shadow duration-150', on && 'shadow-[0_0_0_2px_rgb(var(--st-surface)),0_0_0_4px_rgb(var(--st-fg))]')}>
          {cover
            ? <WallThumb src={cover.asset?.url} alt="" shape={cover.outputFormat ?? 'landscape'} />
            : <span className="grid aspect-video place-items-center rounded-lg bg-st-fill text-ui-sm text-st-fg-2">{library.projects.noImage}</span>}
          <Tick on={on} className="absolute right-2 top-2" />
        </span>
        <span className="mt-2 line-clamp-2 break-words text-ui-sm font-medium text-st-fg">{project.name}</span>
        {note && <span id={`batch-gap-${project.id}`} className={cn('mt-0.5 block text-ui-xs', on && gap ? 'text-st-warning-fg' : 'text-st-fg-3')}>{note}</span>}
      </label>
    </li>
  );
}

/** The mark on a picture that can be chosen: empty, or ticked. */
export const Tick = ({ on, className }: { on: boolean; className?: string }) => (
  <span
    aria-hidden="true"
    className={cn(
      'grid size-6 place-items-center rounded-full transition-colors duration-150 [&_svg]:size-3.5',
      on ? 'bg-st-fg text-st-shell' : 'bg-st-shell/50 text-transparent shadow-[inset_0_0_0_1.5px_rgb(var(--st-fg)/0.75)] group-hover:bg-st-shell/80',
      className,
    )}
  >
    <Check strokeWidth={3} />
  </span>
);

const PickerSkeleton = ({ className }: { className?: string }) => (
  <div role="status">
    <span className="sr-only">{common.loading}</span>
    <div aria-hidden="true" className={cn(GRID, className)}>
      {Array.from({ length: 6 }, (_, index) => <div key={index}><Skeleton className="aspect-video rounded-lg" /><Skeleton className="mt-2.5 h-4 w-3/4" /></div>)}
    </div>
  </div>
);

/** No video yet: the page is the choice itself. */
export function BatchStart({ list, onStart }: { list: List; onStart: (ids: string[]) => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const failed = list.error && !list.data ? studioError(list.error).message : null;
  return (
    <Page width="medium">
      <PageHeader title={list.data && !list.projects.length ? text.title : text.add.title} />
      {failed ? (
        <LoadError retrying={list.isFetching} onRetry={() => void list.refetch()}>{failed}</LoadError>
      ) : list.data && !list.projects.length ? (
        <EmptyLibrary title={library.projects.empty} />
      ) : (
        <Picker list={list} picked={picked} onPick={setPicked} />
      )}
      {picked.length > 0 && (
        <div className="st-rise sticky bottom-0 z-10 -mb-4 mt-6 flex flex-wrap items-center justify-end gap-x-6 gap-y-3 bg-st-surface py-4 max-md:bottom-[calc(var(--st-tabbar)+env(safe-area-inset-bottom))]">
          <Outcome list={list} picked={picked} className="mr-auto min-w-0 flex-1 basis-64" />
          <Button variant="solid" size="lg" className="max-sm:w-full" onClick={() => onStart(picked)}>{text.add.go(picked.length)}</Button>
        </div>
      )}
    </Page>
  );
}

/** The same choice over the page, to add or take off a video. Each tick counts at once. */
export function BatchAdd({ list, open, onOpenChange, picked, known, onPick, disabled }: PickerProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="lg" title={text.add.title} footer={<><Outcome list={list} picked={picked} known={known} className="min-w-0 sm:mr-auto" /><Button variant="solid" onClick={() => onOpenChange(false)}>{common.done}</Button></>}>
      <Picker list={list} picked={picked} known={known} onPick={onPick} disabled={disabled} className="pt-1" />
    </Dialog>
  );
}
