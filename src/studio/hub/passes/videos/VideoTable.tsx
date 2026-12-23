import React, { useState } from 'react';
import { MoreHorizontal, RefreshCw, Replace, Trash2 } from 'lucide-react';
import type { PassVideoWatchRow } from '../../../../api/creatorBusiness';
import type { CreatorPassVideo, PassVideoStat } from '../../../../types/creatorBusiness';
import type { PassVideo } from '../../../../types/pass';
import { common } from '../../../copy/common';
import { hubPasses } from '../../../copy/hubPasses';
import { Button, IconButton, Menu, MenuItem, Table, Thumb, type TableColumn } from '../../../ui';
import { formatRatio, screenWords } from '../../business/businessFormat';
import { formatDuration } from '../passHelpers';

const words = hubPasses.videos;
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
}

export interface VideoTableProps extends VideoActions {
  lines: readonly VideoLine[];
  /** By video. Missing: they could not be read, and nothing is said about them. */
  opened?: ReadonlyMap<string, PassVideoStat>;
  plays?: ReadonlyMap<string, PassVideoWatchRow>;
}

function VideoMenu({ line, checking, onCheck, onReplace, onRemove }: { line: VideoLine } & VideoActions) {
  const { own } = line;
  if (!own || !(own.canCheck || own.canReplace || own.canRemove)) return null;
  const label = words.actionsFor(line.title);
  return (
    <Menu label={label} trigger={<IconButton label={label} size="sm" loading={checking === line.id}><MoreHorizontal aria-hidden="true" /></IconButton>}>
      {own.canCheck && <MenuItem icon={<RefreshCw aria-hidden="true" />} disabled={Boolean(checking)} onSelect={() => onCheck(own)}>{words.check}</MenuItem>}
      {own.canReplace && <MenuItem icon={<Replace aria-hidden="true" />} onSelect={() => onReplace(line)}>{words.replace}</MenuItem>}
      {own.canRemove && <MenuItem tone="danger" icon={<Trash2 aria-hidden="true" />} onSelect={() => onRemove(line)}>{words.remove}</MenuItem>}
    </Menu>
  );
}

/** The name of a video; when nobody can play it, why, and the way to fix it. */
function VideoName({ line, onReplace }: { line: VideoLine; onReplace: (line: VideoLine) => void }) {
  const { own } = line;
  return (
    <span className="flex items-center gap-3">
      <Thumb src={line.thumbnail} alt="" className="w-24 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-st-fg">{line.title}</span>
        <span className="block text-ui-sm tabular-nums text-st-fg-2">{formatDuration(line.seconds)}</span>
        {own?.problem && (
          <span className="mt-1 block text-ui-sm">
            <span className="block text-st-warning-fg">{screenWords(own.problemReason ?? '')}</span>
            {!own.canRemove && own.removeBlockedReason && <span className="mt-1 block text-st-fg-2">{screenWords(own.removeBlockedReason)}</span>}
            {own.canReplace && <Button size="sm" className="mt-2" onClick={() => onReplace(line)}>{words.replace}</Button>}
          </span>
        )}
      </span>
    </span>
  );
}

const average = (row: PassVideoWatchRow) =>
  row.averagesWithheld ? words.tooFew : row.averagePercentWatched === null ? words.unknown : formatRatio(Math.round(row.averagePercentWatched) / 100);

/** The videos of the pass in the order of the pass, and who watched them. */
export function VideoTable({ lines, opened, plays, ...actions }: VideoTableProps) {
  const [all, setAll] = useState(false);
  const rows = all ? lines : lines.slice(0, SCREENFUL);
  const columns: TableColumn<VideoLine>[] = [{ key: 'video', header: words.video, cell: (line) => <VideoName line={line} onReplace={actions.onReplace} /> }];
  if (opened) columns.push({
    key: 'opened', header: words.opened, align: 'end', from: 'sm',
    cell: ({ id }) => { const stat = opened.get(id); return stat && (stat.holders ? words.of(stat.openedBy, stat.holders) : words.noHolder); },
  });
  if (plays) columns.push(
    { key: 'finished', header: words.finished, align: 'end', from: 'md', cell: ({ id }) => { const row = plays.get(id); return row && row.buyersStarted > 0 && words.of(row.buyersCompleted, row.buyersStarted); } },
    { key: 'average', header: words.average, align: 'end', from: 'lg', cell: ({ id }) => { const row = plays.get(id); return row && row.buyersStarted > 0 && average(row); } },
  );
  columns.push({ key: 'actions', header: words.actions, hideHeader: true, align: 'end', className: 'px-0', cell: (line) => <VideoMenu line={line} {...actions} /> });

  return (
    <>
      <div className="-mx-3"><Table label={words.label} columns={columns} rows={rows} rowKey={(line) => line.id} /></div>
      {rows.length < lines.length && <Button variant="ghost" className="mt-3" onClick={() => setAll(true)}>{common.showMore}</Button>}
    </>
  );
}
