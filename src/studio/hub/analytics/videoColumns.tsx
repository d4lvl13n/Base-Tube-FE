import React from 'react';
import type { VideoPerformanceItem } from '../../../types/analytics';
import { hubAnalytics } from '../../copy/hubAnalytics';
import { shortDay } from '../../time';
import { Thumb, type TableColumn } from '../../ui';
import type { VideoSort } from './address';
import { formatDuration } from './metrics';
import { count } from './parts';

const words = hubAnalytics.videos.columns;
const none = <span className="text-st-fg-3">{hubAnalytics.none}</span>;

/** An average needs a view: without one there is nothing to say, not 0. */
const average = (video: VideoPerformanceItem, value: string) => (video.views > 0 ? value : none);

const COLUMNS: ReadonlyArray<TableColumn<VideoPerformanceItem> & { key: VideoSort }> = [
  { key: 'views', header: words.views, from: 'sm', cell: (video) => count(video.views) },
  { key: 'likes', header: words.likes, from: 'md', cell: (video) => count(video.likes) },
  { key: 'comments', header: words.comments, from: 'md', cell: (video) => count(video.comments) },
  { key: 'time', header: words.time, from: 'xl', cell: (video) => average(video, formatDuration(video.average_watch_duration_seconds)) },
  { key: 'part', header: words.part, from: 'lg', cell: (video) => average(video, hubAnalytics.part(video.average_percentage_viewed)) },
  { key: 'added', header: words.added, from: 'xl', cell: (video) => shortDay(video.createdAt) },
];

/** The video, then its figures. The one the list is sorted by is there at every width. */
export const videoColumns = (sort: VideoSort): Array<TableColumn<VideoPerformanceItem>> => [
  {
    key: 'video',
    header: words.video,
    cell: (video) => (
      <span className="flex items-center gap-3">
        <Thumb src={video.thumbnail_url} alt="" className="w-16 shrink-0 sm:w-20" />
        <span className="min-w-0 truncate">{video.title || hubAnalytics.untitled}</span>
      </span>
    ),
  },
  ...COLUMNS.map((column) => ({
    ...column,
    align: 'end' as const,
    sortable: true,
    from: column.key === sort ? undefined : column.from,
    // A long name takes several lines on a phone, so that the title keeps its place.
    className: 'max-sm:whitespace-normal',
  })),
];
