import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { TopComment } from '../../../types/analytics';
import { hubAnalytics } from '../../copy/hubAnalytics';
import { timeAgo } from '../../time';
import { Avatar, Panel } from '../../ui';
import type { Period } from './address';
import { isVisibleComment } from './metrics';
import { FailedRequests, Previous } from './parts';
import { statistics } from './queries';

const words = hubAnalytics.reactions;

/** The comments people liked most. Each opens its video, where it can be answered. */
export function TopComments({ channelId, period }: { channelId: string; period: Period }) {
  const list = useQuery(statistics.topComments(channelId, period));
  if (list.isError) return <FailedRequests requests={[list]}>{words.failedComments}</FailedRequests>;
  const comments = list.data?.filter(isVisibleComment) ?? [];
  if (!comments.length) return null;
  return (
    <Panel title={words.topComments} bodyClassName="px-2 pb-2 pt-3">
      <Previous shown={list.isPlaceholderData}>
        <ul>{comments.map((comment) => <li key={comment.id}><Comment comment={comment} /></li>)}</ul>
      </Previous>
    </Panel>
  );
}

const Comment = ({ comment }: { comment: TopComment }) => (
  <Link to={`/video/${comment.videoId}`} className="flex gap-3 rounded-lg px-3 py-2.5 transition-colors duration-150 hover:bg-st-fill">
    <Avatar src={comment.avatar} name={comment.username || hubAnalytics.none} />
    <span className="min-w-0 flex-1">
      <span className="flex items-baseline gap-2">
        <span className="truncate font-medium text-st-fg">{comment.username}</span>
        <span className="shrink-0 text-ui-xs text-st-fg-3">{timeAgo(comment.date)}</span>
      </span>
      <span className="mt-0.5 line-clamp-3 text-st-fg">{comment.comment}</span>
      <span className="mt-1 flex gap-3 text-ui-sm text-st-fg-2">
        {comment.likes > 0 && <span className="shrink-0 tabular-nums">{hubAnalytics.chart.values.likes(comment.likes)}</span>}
        <span className="truncate">{comment.videoTitle || hubAnalytics.untitled}</span>
      </span>
    </span>
    <ChevronRight aria-hidden="true" className="size-4 shrink-0 self-center text-st-fg-3" />
  </Link>
);
