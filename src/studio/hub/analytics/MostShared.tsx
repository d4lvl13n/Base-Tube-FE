import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { hubAnalytics } from '../../copy/hubAnalytics';
import { LinkRow, Panel, Thumb } from '../../ui';
import type { Period } from './address';
import { FailedRequests, Previous } from './parts';
import { statistics } from './queries';

const words = hubAnalytics.reactions;

/** The videos people send to others. Not drawn before the first share. */
export function MostShared({ channelId, period, onOpenVideo }: { channelId: string; period: Period; onOpenVideo: (id: string) => void }) {
  const { data, isPlaceholderData, ...request } = useQuery(statistics.mostShared(channelId, period));
  if (request.isError) return <FailedRequests requests={[request]}>{words.failedShared}</FailedRequests>;
  const videos = data?.items.filter((video) => video.shares > 0);
  if (!data || !videos?.length) return null;
  // The server can answer for another period than the one asked: then it is said.
  const other = !isPlaceholderData && data.appliedPeriod !== period && hubAnalytics.lastDays[data.appliedPeriod];
  return (
    <Panel title={words.mostShared} actions={other && <span className="text-ui-sm text-st-fg-2">{other}</span>} bodyClassName="px-2 pb-2 pt-3">
      <Previous shown={isPlaceholderData}>
        <ul>
          {videos.map((video) => (
            <li key={video.id}>
              <LinkRow
                onClick={() => onOpenVideo(video.id)}
                leading={<Thumb src={video.thumbnail} alt="" className="w-20 shrink-0" />}
                title={video.title || hubAnalytics.untitled}
                detail={hubAnalytics.chart.values.shares(video.shares)}
              />
            </li>
          ))}
        </ul>
      </Previous>
    </Panel>
  );
}
