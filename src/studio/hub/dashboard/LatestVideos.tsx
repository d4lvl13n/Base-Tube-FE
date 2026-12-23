import React from 'react';
import type { Video } from '../../../types/video';
import { hub } from '../../copy/hub';
import { timeAgo } from '../../time';
import { Badge, ButtonLink, LinkRow, LoadError, Panel, Skeleton, Thumb } from '../../ui';
import type { useLatestVideos } from './useLatestVideos';

const words = hub.latest;
const ROWS = 5;

/** What is out of the ordinary with a video. A public video that plays has no badge. */
function VideoState({ video }: { video: Video }) {
  if (video.status === 'failed') return <Badge tone="danger">{words.failedVideo}</Badge>;
  if (video.status === 'pending' || video.status === 'processing') return <Badge>{words.processing}</Badge>;
  return video.is_public ? null : <Badge>{words.private}</Badge>;
}

const cover = ({ thumbnail_url: url, thumbnail_urls: sizes }: Video) => url || sizes?.medium || sizes?.large || sizes?.small || sizes?.original;

/** The newest videos: a row opens the video in the Videos page. */
export function LatestVideos({ latest }: { latest: ReturnType<typeof useLatestVideos> }) {
  const { videos, isPending, isError, isFetching, refetch } = latest;
  return (
    <Panel title={words.title} actions={<ButtonLink to="/creator-hub/videos" variant="ghost" size="sm">{words.all}</ButtonLink>} bodyClassName="px-2 pb-2 pt-3">
      {isError && !videos ? (
        <LoadError className="mx-3 mb-3" retrying={isFetching} onRetry={() => void refetch()}>{words.failed}</LoadError>
      ) : isPending || !videos ? (
        <div aria-hidden="true">
          {Array.from({ length: ROWS }, (_, row) => (
            <div key={row} className="flex items-center gap-3 px-3 py-2">
              <Skeleton className="h-[3.375rem] w-24 shrink-0 rounded-lg" />
              <div className="flex-1 space-y-2"><Skeleton className="h-4 w-2/5" /><Skeleton className="h-3 w-1/5" /></div>
            </div>
          ))}
        </div>
      ) : (
        <ul>
          {videos.map((video) => (
            <li key={video.id}>
              <LinkRow
                to={`/creator-hub/videos?highlight=${video.id}`}
                leading={<Thumb src={cover(video)} alt="" className="w-24 shrink-0" />}
                title={video.title || words.untitled}
                detail={<><span>{words.views(video.views_count ?? 0)}</span><span>{timeAgo(video.createdAt)}</span></>}
                trailing={<VideoState video={video} />}
              />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
