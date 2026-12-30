import React, { useState } from 'react';
import { ArrowDown, ArrowUp, MoreHorizontal, Pencil, RefreshCw, Replace, Trash2 } from 'lucide-react';
import type { PassVideoWatchRow } from '../../../../api/creatorBusiness';
import type { CreatorPassVideo, PassVideoStat } from '../../../../types/creatorBusiness';
import type { PassVideo } from '../../../../types/pass';
import { common } from '../../../copy/common';
import { hubPasses } from '../../../copy/hubPasses';
import { hubPassSpace } from '../../../copy/hubPassSpace';
import { Button, IconButton, Menu, MenuItem, MenuSeparator, Table, Thumb, type TableColumn } from '../../../ui';
import { formatRatio } from '../../business/businessFormat';
import { hubError } from '../../hubError';
import { AddDescription, DESCRIPTION_MAX, InPlaceForm, useInPlace } from '../InPlace';
import { formatDuration } from '../passHelpers';

const words = hubPasses.videos;
const { order, description: about } = hubPassSpace;
const SCREENFUL = 20;

export interface VideoLine {
  id: string;
  title: string;
  thumbnail: string | null;
  seconds?: number | null;
  /** What can be done with it. Missing until the creator's own list is read. */
  own?: CreatorPassVideo;
}

/** The creator's list, or the videos of the pass itself while that list is on its way. */
export const videoLines = (own: readonly CreatorPassVideo[] | undefined, fallback: readonly PassVideo[]): VideoLine[] =>
  own
    ? own.map((video, index) => ({ id: video.videoId, title: video.title || words.untitled(index + 1), thumbnail: video.thumbnailUrl, seconds: video.durationSeconds, own: video }))
    : fallback.map((video, index) => ({ id: video.id, title: video.title || words.untitled(index + 1), thumbnail: video.thumbnail_url, seconds: video.duration }));

export interface VideoActions {
  /** The video YouTube is being asked about. */
  checking?: string;
  onCheck: (video: CreatorPassVideo) => void;
  onReplace: (line: VideoLine) => void;
  onRemove: (line: VideoLine) => void;
  /** One place up (-1) or down (1). */
  onMove: (line: VideoLine, by: -1 | 1) => void;
  /** Null removes the description. */
  onDescribe: (line: VideoLine, description: string | null) => Promise<unknown>;
}

export interface VideoTableProps extends VideoActions {
  lines: readonly VideoLine[];
  /** By video. Missing: they could not be read, and nothing is said about them. */
  opened?: ReadonlyMap<string, PassVideoStat>;
  plays?: ReadonlyMap<string, PassVideoWatchRow>;
}

function VideoMenu({ line, lines, checking, onCheck, onReplace, onRemove, onMove }: { line: VideoLine; lines: readonly VideoLine[] } & VideoActions) {
  const { own } = line;
  const several = lines.length > 1;
  const changes = Boolean(own && (own.canCheck || own.canReplace || own.canRemove));
  if (!own || !(several || changes)) return null;
  const label = words.actionsFor(line.title);
  return (
    <Menu label={label} trigger={<IconButton label={label} size="sm" loading={checking === line.id}><MoreHorizontal aria-hidden="true" /></IconButton>}>
      {several && <MenuItem icon={<ArrowUp aria-hidden="true" />} disabled={line.id === lines[0].id} onSelect={() => onMove(line, -1)}>{order.up}</MenuItem>}
      {several && <MenuItem icon={<ArrowDown aria-hidden="true" />} disabled={line.id === lines[lines.length - 1].id} onSelect={() => onMove(line, 1)}>{order.down}</MenuItem>}
      {several && changes && <MenuSeparator />}
      {own.canCheck && <MenuItem icon={<RefreshCw aria-hidden="true" />} disabled={Boolean(checking)} onSelect={() => onCheck(own)}>{words.check}</MenuItem>}
      {own.canReplace && <MenuItem icon={<Replace aria-hidden="true" />} onSelect={() => onReplace(line)}>{words.replace}</MenuItem>}
      {own.canRemove && <MenuItem tone="danger" icon={<Trash2 aria-hidden="true" />} onSelect={() => onRemove(line)}>{words.remove}</MenuItem>}
    </Menu>
  );
}

/** The name of a video and what it is about; when nobody can play it, why, and the way to fix it. */
function VideoName({ line, onReplace, onDescribe }: { line: VideoLine } & Pick<VideoActions, 'onReplace' | 'onDescribe'>) {
  const { own } = line;
  const { editing, opener, open, close } = useInPlace();
  return (
    <div className="flex items-start gap-3">
      <Thumb src={line.thumbnail} alt="" className="w-24 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-st-fg">{line.title}</p>
        <div className="flex min-h-8 items-center gap-3 text-ui-sm tabular-nums text-st-fg-2">
          {formatDuration(line.seconds)}
          {own && !own.description && !editing && <AddDescription ref={opener} title={line.title} onClick={open} />}
        </div>
        {own && editing ? (
          <InPlaceForm label={about.label(line.title)} value={own.description ?? ''} max={DESCRIPTION_MAX} action={about.save} onSave={(text) => onDescribe(line, text || null)} failed={(error) => hubError(error, about.failed)} onClose={close} />
        ) : own?.description && (
          <div className="flex items-start gap-1">
            <p className="line-clamp-2 min-w-0 whitespace-pre-wrap break-words text-ui-sm text-st-fg-2">{own.description}</p>
            <IconButton ref={opener} size="sm" label={about.edit(line.title)} onClick={open} className="-my-1.5"><Pencil aria-hidden="true" /></IconButton>
          </div>
        )}
        {own?.problem && (
          <div className="mt-1 text-ui-sm">
            <p className="text-st-warning-fg">{words.problems[own.problem]}</p>
            {!own.canRemove && <p className="mt-1 text-st-fg-2">{words.onlyOne}</p>}
            {own.canReplace && <Button size="sm" className="mt-2" onClick={() => onReplace(line)}>{words.replace}</Button>}
          </div>
        )}
      </div>
    </div>
  );
}

const average = (row: PassVideoWatchRow) =>
  row.averagesWithheld ? words.tooFew : row.averagePercentWatched === null ? words.unknown : formatRatio(Math.round(row.averagePercentWatched) / 100);

/** The videos of the pass in the order of the pass, and who watched them. */
export function VideoTable({ lines, opened, plays, ...actions }: VideoTableProps) {
  const [all, setAll] = useState(false);
  const rows = all ? lines : lines.slice(0, SCREENFUL);
  const columns: TableColumn<VideoLine>[] = [{ key: 'video', header: words.video, className: 'whitespace-normal', cell: (line) => <VideoName line={line} onReplace={actions.onReplace} onDescribe={actions.onDescribe} /> }];
  if (opened) columns.push({
    key: 'opened', header: words.opened, align: 'end', from: 'sm',
    cell: ({ id }) => { const stat = opened.get(id); return stat && (stat.holders ? words.of(stat.openedBy, stat.holders) : words.noHolder); },
  });
  if (plays) columns.push(
    { key: 'finished', header: words.finished, align: 'end', from: 'md', cell: ({ id }) => { const row = plays.get(id); return row && row.buyersStarted > 0 && words.of(row.buyersCompleted, row.buyersStarted); } },
    { key: 'average', header: words.average, align: 'end', from: 'lg', cell: ({ id }) => { const row = plays.get(id); return row && row.buyersStarted > 0 && average(row); } },
  );
  columns.push({ key: 'actions', header: words.actions, hideHeader: true, align: 'end', className: 'px-0', cell: (line) => <VideoMenu line={line} lines={lines} {...actions} /> });

  return (
    <>
      <div className="-mx-3"><Table label={words.label} columns={columns} rows={rows} rowKey={(line) => line.id} /></div>
      {rows.length < lines.length && <Button variant="ghost" className="mt-3" onClick={() => setAll(true)}>{common.showMore}</Button>}
    </>
  );
}
